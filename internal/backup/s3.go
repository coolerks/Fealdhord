package backup

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"path"
	"regexp"
	"sort"
	"strings"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/coolerks/Fealdhord/internal/netproxy"
)

const (
	metaDeviceID   = "fealdhord-device-id"
	metaDeviceName = "fealdhord-device-name"
	metaCreatedAt  = "fealdhord-created-at"
	metaOS         = "fealdhord-os"
	metaAppVersion = "fealdhord-app-version"
	metaIncludes   = "fealdhord-includes"
)

// RemoteBackupItem 表示 S3 桶中属于折栈的一份备份对象（可能来自当前或其他设备）。
type RemoteBackupItem struct {
	Key        string `json:"key"`
	DeviceID   string `json:"device_id"`
	DeviceName string `json:"device_name"`
	IsCurrent  bool   `json:"is_current"`
	CreatedAt  string `json:"created_at"`
	OS         string `json:"os"`
	AppVersion string `json:"app_version"`
	SizeBytes  int64  `json:"size_bytes"`
}

type S3TestResult struct {
	Connected       bool   `json:"connected"`
	CanWrite        bool   `json:"can_write"`
	CanDelete       bool   `json:"can_delete"`
	Message         string `json:"message"`
	CleanupWarning  string `json:"cleanup_warning,omitempty"`
}

// s3Backend 抽象对象存储操作，便于生产使用 aws-sdk-go-v2 及单元测试注入 mock。
type s3Backend interface {
	PutFile(ctx context.Context, key, filePath string, metadata map[string]string) error
	GetFile(ctx context.Context, key, dstPath string) error
	List(ctx context.Context, prefix string) ([]s3ListedObject, error)
	HeadMetadata(ctx context.Context, key string) (map[string]string, error)
	Delete(ctx context.Context, key string) error
	PutSmall(ctx context.Context, key string, body []byte) error
}

type s3ListedObject struct {
	Key          string
	Size         int64
	LastModified time.Time
}

type awsS3Backend struct {
	client *s3.Client
	bucket string
}

func validateS3Endpoint(endpoint string) error {
	trimmed := strings.TrimSpace(endpoint)
	if trimmed == "" {
		return nil // AWS S3 默认留空
	}
	u, err := url.Parse(trimmed)
	if err != nil || u.Host == "" {
		return errors.New("接口地址格式无效，请填写完整 URL（例如 https://...）")
	}
	scheme := strings.ToLower(u.Scheme)
	if scheme == "https" {
		return nil
	}
	if scheme == "http" {
		if isLocalOrPrivateHost(u.Hostname()) {
			return nil
		}
		return errors.New("公网接口地址必须使用 HTTPS，仅本机或局域网服务允许 HTTP")
	}
	return errors.New("接口地址仅支持 https:// 或局域网 http://")
}

func isLocalOrPrivateHost(host string) bool {
	lower := strings.ToLower(strings.TrimSpace(host))
	if lower == "localhost" || strings.HasSuffix(lower, ".local") || strings.HasSuffix(lower, ".lan") {
		return true
	}
	ip := net.ParseIP(lower)
	if ip == nil {
		return false
	}
	return ip.IsLoopback() || ip.IsPrivate() || ip.IsLinkLocalUnicast()
}

func newAWSS3Backend(cfg S3Config, secretKey string) (s3Backend, error) {
	if strings.TrimSpace(cfg.Bucket) == "" {
		return nil, errors.New("请填写存储桶名称")
	}
	if strings.TrimSpace(cfg.AccessKey) == "" || strings.TrimSpace(secretKey) == "" {
		return nil, errors.New("请填写 Access Key 和 Secret")
	}
	if err := validateS3Endpoint(cfg.Endpoint); err != nil {
		return nil, err
	}
	region := strings.TrimSpace(cfg.Region)
	if region == "" {
		region = "us-east-1"
	}
	transport := http.DefaultTransport.(*http.Transport).Clone()
	transport.Proxy = netproxy.ProxyFunc
	httpClient := &http.Client{
		Transport: transport,
		Timeout:   10 * time.Minute,
	}

	awsCfg := aws.Config{
		Region:      region,
		Credentials: credentials.NewStaticCredentialsProvider(strings.TrimSpace(cfg.AccessKey), strings.TrimSpace(secretKey), ""),
		HTTPClient:  httpClient,
		// 兼容 R2 / 阿里云 OSS / Backblaze B2 / MinIO：仅在明确要求时发送额外校验和头
		RequestChecksumCalculation: aws.RequestChecksumCalculationWhenRequired,
		ResponseChecksumValidation: aws.ResponseChecksumValidationWhenRequired,
	}

	client := s3.NewFromConfig(awsCfg, func(o *s3.Options) {
		if ep := strings.TrimSpace(cfg.Endpoint); ep != "" {
			o.BaseEndpoint = aws.String(ep)
		}
		o.UsePathStyle = cfg.PathStyle
	})
	return &awsS3Backend{client: client, bucket: strings.TrimSpace(cfg.Bucket)}, nil
}

func (b *awsS3Backend) PutFile(ctx context.Context, key, filePath string, metadata map[string]string) error {
	f, err := os.Open(filePath)
	if err != nil {
		return err
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil {
		return err
	}
	_, err = b.client.PutObject(ctx, &s3.PutObjectInput{
		Bucket:        aws.String(b.bucket),
		Key:           aws.String(key),
		Body:          f,
		ContentLength: aws.Int64(info.Size()),
		ContentType:   aws.String("application/octet-stream"),
		Metadata:      metadata,
	})
	return err
}

func (b *awsS3Backend) PutSmall(ctx context.Context, key string, body []byte) error {
	_, err := b.client.PutObject(ctx, &s3.PutObjectInput{
		Bucket:        aws.String(b.bucket),
		Key:           aws.String(key),
		Body:          bytes.NewReader(body),
		ContentLength: aws.Int64(int64(len(body))),
		ContentType:   aws.String("text/plain"),
	})
	return err
}

func (b *awsS3Backend) GetFile(ctx context.Context, key, dstPath string) error {
	resp, err := b.client.GetObject(ctx, &s3.GetObjectInput{
		Bucket: aws.String(b.bucket),
		Key:    aws.String(key),
	})
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	out, err := os.OpenFile(dstPath, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	_, copyErr := io.Copy(out, resp.Body)
	syncErr := out.Sync()
	closeErr := out.Close()
	if err := errors.Join(copyErr, syncErr, closeErr); err != nil {
		_ = os.Remove(dstPath)
		return err
	}
	return nil
}

func (b *awsS3Backend) List(ctx context.Context, prefix string) ([]s3ListedObject, error) {
	var out []s3ListedObject
	paginator := s3.NewListObjectsV2Paginator(b.client, &s3.ListObjectsV2Input{
		Bucket: aws.String(b.bucket),
		Prefix: aws.String(prefix),
	})
	for paginator.HasMorePages() {
		page, err := paginator.NextPage(ctx)
		if err != nil {
			return nil, err
		}
		for _, obj := range page.Contents {
			if obj.Key == nil {
				continue
			}
			var lm time.Time
			if obj.LastModified != nil {
				lm = obj.LastModified.UTC()
			}
			var sz int64
			if obj.Size != nil {
				sz = *obj.Size
			}
			out = append(out, s3ListedObject{Key: *obj.Key, Size: sz, LastModified: lm})
		}
	}
	return out, nil
}

func (b *awsS3Backend) HeadMetadata(ctx context.Context, key string) (map[string]string, error) {
	resp, err := b.client.HeadObject(ctx, &s3.HeadObjectInput{
		Bucket: aws.String(b.bucket),
		Key:    aws.String(key),
	})
	if err != nil {
		return nil, err
	}
	return resp.Metadata, nil
}

func (b *awsS3Backend) Delete(ctx context.Context, key string) error {
	_, err := b.client.DeleteObject(ctx, &s3.DeleteObjectInput{
		Bucket: aws.String(b.bucket),
		Key:    aws.String(key),
	})
	return err
}

func normalizePrefix(raw string) string {
	trimmed := strings.Trim(strings.TrimSpace(raw), "/")
	if trimmed == "" {
		return "fealdhord"
	}
	return path.Join(trimmed, "fealdhord")
}

func deviceObjectPrefix(cfgPrefix, deviceID string) string {
	return normalizePrefix(cfgPrefix) + "/" + deviceID + "/"
}

func rootObjectPrefix(cfgPrefix string) string {
	return normalizePrefix(cfgPrefix) + "/"
}

func buildRemoteObjectKey(cfgPrefix, deviceID, goos, goarch string, now time.Time) string {
	ts := now.UTC().Format("20060102T150405Z")
	return fmt.Sprintf("%s%s_%s_%s.fhbak", deviceObjectPrefix(cfgPrefix, deviceID), ts, goos, goarch)
}

func parseRemoteKeyMeta(rootPrefix, key string) (deviceID, osName, createdAt string, ok bool) {
	if !strings.HasPrefix(key, rootPrefix) || !strings.HasSuffix(key, ".fhbak") {
		return "", "", "", false
	}
	rel := strings.TrimPrefix(key, rootPrefix)
	parts := strings.Split(rel, "/")
	if len(parts) != 2 || parts[0] == "" || parts[1] == "" {
		return "", "", "", false
	}
	deviceID = parts[0]
	base := strings.TrimSuffix(parts[1], ".fhbak")
	segs := strings.Split(base, "_")
	if len(segs) >= 2 {
		if t, err := time.Parse("20060102T150405Z", segs[0]); err == nil {
			createdAt = t.UTC().Format(time.RFC3339)
		}
		osName = segs[1]
	}
	return deviceID, osName, createdAt, true
}

func listRemoteBackups(ctx context.Context, backend s3Backend, cfgPrefix, currentDeviceID string) ([]RemoteBackupItem, error) {
	root := rootObjectPrefix(cfgPrefix)
	objects, err := backend.List(ctx, root)
	if err != nil {
		return nil, err
	}
	items := make([]RemoteBackupItem, 0, len(objects))
	for _, obj := range objects {
		devID, osName, created, ok := parseRemoteKeyMeta(root, obj.Key)
		if !ok {
			continue
		}
		item := RemoteBackupItem{
			Key:        obj.Key,
			DeviceID:   devID,
			DeviceName: devID,
			IsCurrent:  devID == currentDeviceID,
			CreatedAt:  created,
			OS:         osName,
			SizeBytes:  obj.Size,
		}
		if item.CreatedAt == "" && !obj.LastModified.IsZero() {
			item.CreatedAt = obj.LastModified.UTC().Format(time.RFC3339)
		}
		if meta, err := backend.HeadMetadata(ctx, obj.Key); err == nil && len(meta) > 0 {
			if v := meta[metaDeviceName]; v != "" {
				item.DeviceName = v
			}
			if v := meta[metaCreatedAt]; v != "" {
				item.CreatedAt = v
			}
			if v := meta[metaOS]; v != "" {
				item.OS = v
			}
			if v := meta[metaAppVersion]; v != "" {
				item.AppVersion = v
			}
		}
		items = append(items, item)
	}
	sort.Slice(items, func(i, j int) bool { return items[i].CreatedAt > items[j].CreatedAt })
	return items, nil
}

var managedBackupFilePattern = regexp.MustCompile(`^[0-9]{8}T[0-9]{6}Z_[a-z0-9]+_[a-z0-9]+\.fhbak$`)

// pruneDeviceRemoteBackups 仅删除当前设备前缀下、文件名与元数据均明确归属折栈本设备且超出 keepCount 的最旧备份对象，
// 绝不触碰其他设备、子目录或用户在桶内手动存放的 .fhbak 文件。
func pruneDeviceRemoteBackups(ctx context.Context, backend s3Backend, cfgPrefix, deviceID string, keepCount int) (int, error) {
	if keepCount <= 0 {
		keepCount = defaultKeepCount
	}
	devPrefix := deviceObjectPrefix(cfgPrefix, deviceID)
	objects, err := backend.List(ctx, devPrefix)
	if err != nil {
		return 0, err
	}
	var owned []s3ListedObject
	for _, obj := range objects {
		if !strings.HasPrefix(obj.Key, devPrefix) {
			continue
		}
		rel := strings.TrimPrefix(obj.Key, devPrefix)
		if strings.Contains(rel, "/") || !managedBackupFilePattern.MatchString(rel) {
			continue
		}
		// 二次核验对象元数据归属当前设备；无法确认归属的对象一律跳过，绝不误删。
		meta, metaErr := backend.HeadMetadata(ctx, obj.Key)
		if metaErr != nil || meta[metaDeviceID] != deviceID {
			continue
		}
		owned = append(owned, obj)
	}
	if len(owned) <= keepCount {
		return 0, nil
	}
	// 按文件名（ISO UTC 时间戳前缀）降序排列，最新在前
	sort.Slice(owned, func(i, j int) bool { return owned[i].Key > owned[j].Key })
	toDelete := owned[keepCount:]
	deleted := 0
	var errs []error
	for _, obj := range toDelete {
		if err := backend.Delete(ctx, obj.Key); err != nil {
			errs = append(errs, fmt.Errorf("删除 %s 失败: %w", path.Base(obj.Key), err))
			continue
		}
		deleted++
	}
	return deleted, errors.Join(errs...)
}
