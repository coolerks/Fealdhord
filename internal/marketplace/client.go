package marketplace

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"time"

	"github.com/coolerks/Fealdhord/internal/netproxy"
)

const (
	defaultUserAgent   = "Fealdhord-Marketplace/1.0"
	defaultHTTPTimeout = 20 * time.Second
	maxJSONResponse    = 16 << 20 // 16 MiB
)

var (
	ErrMarketUnavailable = errors.New("MarketUnavailable")
	ErrMarketRateLimited = errors.New("MarketRateLimited")
	ErrMarketNotFound    = errors.New("MarketNotFound")
	ErrMarketInvalidData = errors.New("MarketInvalidData")
	ErrQueryTooShort     = errors.New("MarketQueryTooShort")
)

func newHTTPClient(timeout time.Duration) *http.Client {
	if timeout <= 0 {
		timeout = defaultHTTPTimeout
	}
	transport := &http.Transport{
		Proxy: netproxy.ProxyFunc,
		DialContext: (&net.Dialer{
			Timeout:   12 * time.Second,
			KeepAlive: 30 * time.Second,
		}).DialContext,
		TLSHandshakeTimeout:   10 * time.Second,
		ResponseHeaderTimeout: timeout,
		IdleConnTimeout:       60 * time.Second,
		ForceAttemptHTTP2:     true,
	}
	return &http.Client{
		Transport: transport,
		Timeout:   timeout,
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			if len(via) >= 5 {
				return errors.New("too many redirects")
			}
			if req.URL.Scheme != "https" && req.URL.Scheme != "http" {
				return errors.New("disallowed redirect scheme")
			}
			return nil
		},
	}
}

func fetchJSON(ctx context.Context, client *http.Client, rawURL string, maxBytes int64, dst any) error {
	if maxBytes <= 0 {
		maxBytes = maxJSONResponse
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, rawURL, nil)
	if err != nil {
		return ErrMarketInvalidData
	}
	req.Header.Set("User-Agent", defaultUserAgent)
	req.Header.Set("Accept", "application/json")

	resp, err := client.Do(req)
	if err != nil {
		if errors.Is(err, context.Canceled) || errors.Is(err, context.DeadlineExceeded) {
			return err
		}
		return fmt.Errorf("%w: %v", ErrMarketUnavailable, err)
	}
	defer resp.Body.Close()

	switch {
	case resp.StatusCode == http.StatusNotFound:
		return ErrMarketNotFound
	case resp.StatusCode == http.StatusTooManyRequests:
		return ErrMarketRateLimited
	case resp.StatusCode == http.StatusBadRequest || resp.StatusCode == http.StatusUnprocessableEntity:
		return ErrQueryTooShort
	case resp.StatusCode < 200 || resp.StatusCode >= 300:
		return fmt.Errorf("%w: status %d", ErrMarketUnavailable, resp.StatusCode)
	}

	body, err := io.ReadAll(io.LimitReader(resp.Body, maxBytes+1))
	if err != nil {
		return fmt.Errorf("%w: %v", ErrMarketUnavailable, err)
	}
	if int64(len(body)) > maxBytes {
		return ErrMarketInvalidData
	}
	if err := json.Unmarshal(body, dst); err != nil {
		return fmt.Errorf("%w: %v", ErrMarketInvalidData, err)
	}
	return nil
}
