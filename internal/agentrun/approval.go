package agentrun

import "context"

const (
	ApprovalAsk           = "ask"
	ApprovalBypass        = "bypass"
	ApprovalDeny          = "deny"
	ApprovalCustom        = "custom"
	AuthorizedArticleTool = "read_article"
)

func ValidApprovalMode(mode string) bool {
	return ValidToolPermission(mode) || mode == ApprovalCustom
}

func ValidToolPermission(mode string) bool {
	return mode == ApprovalAsk || mode == ApprovalBypass || mode == ApprovalDeny
}

type approvalKey struct{}
type toolPermissionsKey struct{}

func WithApprovalMode(ctx context.Context, mode string) context.Context {
	return context.WithValue(ctx, approvalKey{}, mode)
}

func ApprovalMode(ctx context.Context) string {
	mode, _ := ctx.Value(approvalKey{}).(string)
	return mode
}

// WithToolPermissions carries a fixed set of rules for an execution context.
func WithToolPermissions(ctx context.Context, rules map[string]string) context.Context {
	return context.WithValue(ctx, toolPermissionsKey{}, rules)
}

func ToolPermission(ctx context.Context, id string) string {
	rules, _ := ctx.Value(toolPermissionsKey{}).(map[string]string)
	return rules[id]
}

// WithLiveToolPermissions supplies the policy for each new call in an interactive turn.
func WithLiveToolPermissions(ctx context.Context, load func() (string, map[string]string, error)) context.Context {
	return context.WithValue(ctx, liveToolPermissionsKey{}, load)
}

type liveToolPermissionsKey struct{}

func snapshotToolPermissions(ctx context.Context) (context.Context, error) {
	load, _ := ctx.Value(liveToolPermissionsKey{}).(func() (string, map[string]string, error))
	if load == nil {
		return ctx, nil
	}
	mode, rules, err := load()
	if err != nil {
		return nil, err
	}
	return WithToolPermissions(WithApprovalMode(ctx, mode), rules), nil
}
