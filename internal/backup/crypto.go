package backup

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/binary"
	"errors"
	"fmt"
	"io"
	"os"

	"golang.org/x/crypto/argon2"
)

const (
	encryptedMagic   = "FHBAK01\x00"
	encryptedVersion = byte(1)
	kdfSaltLen       = 16
	baseNonceLen     = 12
	chunkPlainSize   = 64 * 1024
	argon2Time       = uint32(3)
	argon2MemoryKiB  = uint32(64 * 1024) // 64 MiB
	argon2Threads    = uint8(4)
	argon2KeyLen     = uint32(32)
	headerSize       = len(encryptedMagic) + 1 + 4 + 4 + 1 + kdfSaltLen + baseNonceLen
)

var (
	ErrWrongPassword  = errors.New("备份密码不正确或备份文件已损坏")
	ErrCorruptArchive = errors.New("备份文件格式无效或已损坏")
)

// IsEncryptedFile 通过文件头魔数检测备份文件是否为加密格式。
func IsEncryptedFile(path string) (bool, error) {
	f, err := os.Open(path)
	if err != nil {
		return false, err
	}
	defer f.Close()
	buf := make([]byte, len(encryptedMagic))
	n, err := io.ReadFull(f, buf)
	if errors.Is(err, io.EOF) || errors.Is(err, io.ErrUnexpectedEOF) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return n == len(encryptedMagic) && string(buf) == encryptedMagic, nil
}

func deriveChunkNonce(base []byte, index uint64) []byte {
	nonce := make([]byte, baseNonceLen)
	copy(nonce, base)
	var counter [8]byte
	binary.BigEndian.PutUint64(counter[:], index)
	for i := 0; i < 8; i++ {
		nonce[baseNonceLen-8+i] ^= counter[i]
	}
	return nonce
}

func chunkAAD(index uint64, final bool) []byte {
	var aad [9]byte
	binary.BigEndian.PutUint64(aad[:8], index)
	if final {
		aad[8] = 1
	}
	return aad[:]
}

// EncryptFile 使用 Argon2id + 分块 AES-256-GCM 流式加密源备份文件至目标路径。
func EncryptFile(srcPath, dstPath, password string) error {
	if password == "" {
		return errors.New("加密密码不能为空")
	}
	in, err := os.Open(srcPath)
	if err != nil {
		return err
	}
	defer in.Close()

	out, err := os.OpenFile(dstPath, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	defer func() {
		if err != nil {
			_ = out.Close()
			_ = os.Remove(dstPath)
		}
	}()

	salt := make([]byte, kdfSaltLen)
	if _, err = rand.Read(salt); err != nil {
		return err
	}
	baseNonce := make([]byte, baseNonceLen)
	if _, err = rand.Read(baseNonce); err != nil {
		return err
	}

	header := make([]byte, 0, headerSize)
	header = append(header, []byte(encryptedMagic)...)
	header = append(header, encryptedVersion)
	header = binary.BigEndian.AppendUint32(header, argon2Time)
	header = binary.BigEndian.AppendUint32(header, argon2MemoryKiB)
	header = append(header, argon2Threads)
	header = append(header, salt...)
	header = append(header, baseNonce...)
	if _, err = out.Write(header); err != nil {
		return err
	}

	key := argon2.IDKey([]byte(password), salt, argon2Time, argon2MemoryKiB, argon2Threads, argon2KeyLen)
	block, err := aes.NewCipher(key)
	if err != nil {
		return err
	}
	aead, err := cipher.NewGCM(block)
	if err != nil {
		return err
	}

	buf := make([]byte, chunkPlainSize)
	var chunkIndex uint64
	for {
		n, readErr := io.ReadFull(in, buf)
		isFinal := errors.Is(readErr, io.EOF) || errors.Is(readErr, io.ErrUnexpectedEOF)
		if readErr != nil && !isFinal {
			err = readErr
			return err
		}
		if n == 0 && chunkIndex > 0 {
			// 若文件大小恰好是 chunkPlainSize 的整数倍，写一个空末块以标记流结束，防截断。
			ct := aead.Seal(nil, deriveChunkNonce(baseNonce, chunkIndex), nil, chunkAAD(chunkIndex, true))
			if err = writeChunk(out, true, ct); err != nil {
				return err
			}
			break
		}
		ct := aead.Seal(nil, deriveChunkNonce(baseNonce, chunkIndex), buf[:n], chunkAAD(chunkIndex, isFinal))
		if err = writeChunk(out, isFinal, ct); err != nil {
			return err
		}
		chunkIndex++
		if isFinal {
			break
		}
	}
	if err = out.Sync(); err != nil {
		return err
	}
	err = out.Close()
	return err
}

func writeChunk(w io.Writer, final bool, ciphertext []byte) error {
	var frame [5]byte
	if final {
		frame[0] = 1
	}
	binary.BigEndian.PutUint32(frame[1:], uint32(len(ciphertext)))
	if _, err := w.Write(frame[:]); err != nil {
		return err
	}
	_, err := w.Write(ciphertext)
	return err
}

// DecryptFile 验证并流式解密加密备份文件至目标路径。
func DecryptFile(srcPath, dstPath, password string) error {
	if password == "" {
		return ErrWrongPassword
	}
	in, err := os.Open(srcPath)
	if err != nil {
		return err
	}
	defer in.Close()

	header := make([]byte, headerSize)
	if _, err := io.ReadFull(in, header); err != nil {
		return ErrCorruptArchive
	}
	if string(header[:len(encryptedMagic)]) != encryptedMagic {
		return ErrCorruptArchive
	}
	pos := len(encryptedMagic)
	version := header[pos]
	pos++
	if version != encryptedVersion {
		return fmt.Errorf("不支持的加密备份格式版本 %d，请升级折栈后重试", version)
	}
	t := binary.BigEndian.Uint32(header[pos : pos+4])
	pos += 4
	mem := binary.BigEndian.Uint32(header[pos : pos+4])
	pos += 4
	threads := header[pos]
	pos++
	if t == 0 || t > 16 || mem == 0 || mem > 512*1024 || threads == 0 || threads > 32 {
		return ErrCorruptArchive
	}
	salt := header[pos : pos+kdfSaltLen]
	pos += kdfSaltLen
	baseNonce := header[pos : pos+baseNonceLen]

	key := argon2.IDKey([]byte(password), salt, t, mem, threads, argon2KeyLen)
	block, err := aes.NewCipher(key)
	if err != nil {
		return err
	}
	aead, err := cipher.NewGCM(block)
	if err != nil {
		return err
	}

	out, err := os.OpenFile(dstPath, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	defer func() {
		if err != nil {
			_ = out.Close()
			_ = os.Remove(dstPath)
		}
	}()

	var chunkIndex uint64
	maxCipherLen := uint32(chunkPlainSize + aead.Overhead())
	for {
		var frame [5]byte
		if _, readErr := io.ReadFull(in, frame[:]); readErr != nil {
			err = ErrCorruptArchive
			return err
		}
		finalFlag := frame[0]
		if finalFlag != 0 && finalFlag != 1 {
			err = ErrCorruptArchive
			return err
		}
		isFinal := finalFlag == 1
		ctLen := binary.BigEndian.Uint32(frame[1:])
		if ctLen > maxCipherLen {
			err = ErrCorruptArchive
			return err
		}
		ct := make([]byte, ctLen)
		if _, readErr := io.ReadFull(in, ct); readErr != nil {
			err = ErrCorruptArchive
			return err
		}
		pt, openErr := aead.Open(nil, deriveChunkNonce(baseNonce, chunkIndex), ct, chunkAAD(chunkIndex, isFinal))
		if openErr != nil {
			err = ErrWrongPassword
			return err
		}
		if len(pt) > 0 {
			if _, err = out.Write(pt); err != nil {
				return err
			}
		}
		chunkIndex++
		if isFinal {
			// 确保文件尾没有多余未认证字节。
			var tail [1]byte
			if n, tailErr := in.Read(tail[:]); n > 0 || (tailErr != nil && !errors.Is(tailErr, io.EOF)) {
				err = ErrCorruptArchive
				return err
			}
			break
		}
	}
	if err = out.Sync(); err != nil {
		return err
	}
	err = out.Close()
	return err
}
