//go:build windows

package settings

import (
	"context"
	"fmt"
	"syscall"
	"unsafe"

	"golang.org/x/sys/windows"
)

// Method indices follow the IDWrite* vtables in dwrite.h.
const (
	dwriteRelease             = 2
	dwriteGetSystemCollection = 3
	dwriteGetFamilyCount      = 3
	dwriteGetFamily           = 4
	dwriteGetFamilyNames      = 6
	dwriteGetStringCount      = 3
	dwriteGetLocaleName       = 6
	dwriteGetString           = 8
)

var (
	dwriteCreateFactory = windows.NewLazySystemDLL("dwrite.dll").NewProc("DWriteCreateFactory")
	dwriteFactoryIID    = windows.GUID{
		Data1: 0xb859ee5a, Data2: 0xd838, Data3: 0x4b5b,
		Data4: [8]byte{0xa2, 0xe8, 0x1a, 0xdc, 0x7d, 0x93, 0xdb, 0x48},
	}
)

type dwriteObject struct {
	methods *[9]uintptr
}

func (o *dwriteObject) release() {
	syscall.SyscallN(o.methods[dwriteRelease], uintptr(unsafe.Pointer(o)))
}

func enumerateSystemFonts(ctx context.Context) ([]SystemFont, error) {
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	if err := dwriteCreateFactory.Find(); err != nil {
		return nil, fmt.Errorf("加载 DirectWrite: %w", err)
	}
	var factory *dwriteObject
	code, _, _ := dwriteCreateFactory.Call(0, uintptr(unsafe.Pointer(&dwriteFactoryIID)), uintptr(unsafe.Pointer(&factory)))
	if int32(code) < 0 || factory == nil {
		return nil, fmt.Errorf("创建 DirectWrite 工厂失败 (%#08x)", uint32(code))
	}
	defer factory.release()

	var collection *dwriteObject
	code, _, _ = syscall.SyscallN(factory.methods[dwriteGetSystemCollection],
		uintptr(unsafe.Pointer(factory)), uintptr(unsafe.Pointer(&collection)), 1)
	if int32(code) < 0 || collection == nil {
		return nil, fmt.Errorf("读取 DirectWrite 系统字体目录失败 (%#08x)", uint32(code))
	}
	defer collection.release()

	count, _, _ := syscall.SyscallN(collection.methods[dwriteGetFamilyCount], uintptr(unsafe.Pointer(collection)))
	fonts := make([]SystemFont, 0, uint32(count))
	for i := uint32(0); i < uint32(count); i++ {
		if err := ctx.Err(); err != nil {
			return nil, err
		}
		font, err := readWindowsFontFamily(collection, i)
		if err != nil {
			return nil, err
		}
		fonts = append(fonts, font)
	}
	return fonts, nil
}

func readWindowsFontFamily(collection *dwriteObject, index uint32) (SystemFont, error) {
	var family *dwriteObject
	code, _, _ := syscall.SyscallN(collection.methods[dwriteGetFamily],
		uintptr(unsafe.Pointer(collection)), uintptr(index), uintptr(unsafe.Pointer(&family)))
	if int32(code) < 0 || family == nil {
		return SystemFont{}, fmt.Errorf("读取 DirectWrite 字体家族失败 (%#08x)", uint32(code))
	}
	defer family.release()

	var names *dwriteObject
	code, _, _ = syscall.SyscallN(family.methods[dwriteGetFamilyNames],
		uintptr(unsafe.Pointer(family)), uintptr(unsafe.Pointer(&names)))
	if int32(code) < 0 || names == nil {
		return SystemFont{}, fmt.Errorf("读取 DirectWrite 字体名称失败 (%#08x)", uint32(code))
	}
	defer names.release()

	count, _, _ := syscall.SyscallN(names.methods[dwriteGetStringCount], uintptr(unsafe.Pointer(names)))
	localized := make([]localizedFontName, 0, uint32(count))
	for i := uint32(0); i < uint32(count); i++ {
		// 128 Unicode code points may take 256 UTF-16 units, plus the terminator.
		var name [257]uint16
		var locale [85]uint16
		code, _, _ := syscall.SyscallN(names.methods[dwriteGetString],
			uintptr(unsafe.Pointer(names)), uintptr(i), uintptr(unsafe.Pointer(&name[0])), uintptr(len(name)))
		if int32(code) < 0 {
			continue
		}
		code, _, _ = syscall.SyscallN(names.methods[dwriteGetLocaleName],
			uintptr(unsafe.Pointer(names)), uintptr(i), uintptr(unsafe.Pointer(&locale[0])), uintptr(len(locale)))
		entry := localizedFontName{name: windows.UTF16ToString(name[:])}
		if int32(code) >= 0 {
			entry.locale = windows.UTF16ToString(locale[:])
		}
		localized = append(localized, entry)
	}
	return systemFontFromNames(localized), nil
}
