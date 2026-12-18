import ael
import ael.ref

# ---------------------------------------------------------------------------
# Interfaces
# ---------------------------------------------------------------------------

ael.Interface("renderer_main_rpc") {
    mechanism = "wire"
    compatibility = "Paired with the shared oRPC contract and Zod schemas in src/shared-contracts."
    delivery = "Request-response and streaming event iterators over Electron MessagePort."
    title = "Renderer-Main oRPC"
    statement = "Carries validated Renderer requests and Main responses over Electron MessagePort without exposing raw tokens."
    preserves = [
        ref.invariant("orpc_zod_validation"),
        ref.invariant("tokens_never_to_renderer"),
        ref.invariant("renderer_orpc_only"),
    ]
}

ael.Interface("worker_main_rpc") {
    mechanism = "wire"
    compatibility = "Paired with the shared worker oRPC contract and Zod schemas in src/shared-contracts."
    delivery = "Request-response and streaming event iterators over Electron MessagePort."
    title = "Main-Worker oRPC"
    statement = "Carries validated Main requests and UtilityProcess results over Electron MessagePort."
    preserves = [
        ref.invariant("orpc_zod_validation"),
        ref.invariant("worker_process_isolation"),
        ref.invariant("no_local_tcp_ports"),
    ]
}

# ---------------------------------------------------------------------------
# State
# ---------------------------------------------------------------------------

ael.State(ref.component("sqlite_drizzle"), "user_data_db") {
    form = "store"
    persistence = "disk"
    access = "owner_only"
    concurrency = "single_owner"
    consistency = "snapshot"
    title = "Application SQLite database"
    statement = "Stores workspaces, settings, encrypted credentials, and GitHub cache under userData."
    preserves = [
        ref.invariant("workspace_read_only"),
        ref.invariant("drizzle_migrate_on_boot"),
    ]
}

ael.State(ref.component("keychain_vault"), "pat_session") {
    form = "model"
    persistence = "memory"
    access = "owner_only"
    title = "PAT session"
    statement = "Holds a PAT in memory only while the OS keyring is unavailable."
    preserves = [
        ref.invariant("keyring_memory_fallback"),
        ref.invariant("tokens_never_plaintext"),
    ]
}

# ---------------------------------------------------------------------------
# Operations
# ---------------------------------------------------------------------------

ael.Operation(ref.component("renderer_fsd"), "register_workspace") {
    interface = ref.interface("renderer_main_rpc")
    title = "Register workspace"
    statement = "Submits a local path through the shared oRPC client and refreshes the workspace list."
    calls = [ref.component("orpc_bridge").operation("workspace_register")]
    post = ["The mutation invalidates the workspace list query after registration resolves."]
    preserves = [ref.invariant("renderer_orpc_only")]
}

ael.Operation(ref.component("renderer_fsd"), "consume_workspace_watch") {
    interface = ref.interface("renderer_main_rpc")
    title = "Consume workspace watch events"
    statement = "Subscribes to workspace watch events through the shared oRPC client."
    calls = [ref.component("orpc_bridge").operation("workspace_watch_stream")]
    preserves = [
        ref.invariant("renderer_orpc_only"),
        ref.invariant("renderer_import_isolation"),
    ]
}

ael.Operation(ref.component("renderer_fsd"), "resolve_github_auth") {
    interface = ref.interface("renderer_main_rpc")
    title = "Request GitHub auth status"
    statement = "Queries GitHub authentication status through the shared oRPC client and renders the method."
    calls = [ref.component("orpc_bridge").operation("auth_status")]
    preserves = [
        ref.invariant("renderer_orpc_only"),
        ref.invariant("tokens_never_to_renderer"),
    ]
}

ael.Operation(ref.component("renderer_fsd"), "request_github_items") {
    interface = ref.interface("renderer_main_rpc")
    title = "Request cached GitHub items"
    statement = "Requests cached issues and pull requests through the shared oRPC client."
    calls = [ref.component("orpc_bridge").operation("list_github_items")]
    preserves = [ref.invariant("renderer_orpc_only")]
}

ael.Operation(ref.component("renderer_fsd"), "request_update_status") {
    interface = ref.interface("renderer_main_rpc")
    title = "Request update status"
    statement = "Queries the update check RPC and renders release availability or a toast."
    calls = [ref.component("orpc_bridge").operation("updates_check")]
    preserves = [ref.invariant("renderer_orpc_only")]
}

ael.Operation(ref.component("orpc_bridge"), "workspace_register") {
    interface = ref.interface("renderer_main_rpc")
    title = "Dispatch workspace registration"
    statement = "Validates workspace.register input and output around the Main registration operation."
    calls = [ref.component("main_process").operation("register_workspace")]
    errors = {
        NOT_A_GIT_REPOSITORY = "Maps Main path and Git failures to a typed RPC error without OS paths."
    }
    preserves = [ref.invariant("orpc_zod_validation")]
}

ael.Operation(ref.component("orpc_bridge"), "workspace_watch_stream") {
    interface = ref.interface("renderer_main_rpc")
    title = "Stream workspace watch events"
    statement = "Validates workspace.watch input and streams Main watch events to the Renderer."
    calls = [ref.component("main_process").operation("watch_workspace")]
    preserves = [
        ref.invariant("orpc_zod_validation"),
        ref.invariant("renderer_orpc_only"),
    ]
}

ael.Operation(ref.component("orpc_bridge"), "auth_status") {
    interface = ref.interface("renderer_main_rpc")
    title = "Dispatch GitHub auth status"
    statement = "Validates GitHub auth status requests and rejects responses that contain token fields."
    calls = [ref.component("keychain_vault").operation("get_auth_status")]
    preserves = [
        ref.invariant("orpc_zod_validation"),
        ref.invariant("tokens_never_to_renderer"),
    ]
}

ael.Operation(ref.component("orpc_bridge"), "list_github_items") {
    interface = ref.interface("renderer_main_rpc")
    title = "Dispatch cached GitHub items"
    statement = "Validates github.list input and returns cached issues and pull requests to the Renderer."
    calls = [ref.component("github_sync").operation("list_workspace_items")]
    preserves = [
        ref.invariant("orpc_zod_validation"),
        ref.invariant("renderer_orpc_only"),
    ]
}

ael.Operation(ref.component("orpc_bridge"), "updates_check") {
    interface = ref.interface("renderer_main_rpc")
    title = "Dispatch update check"
    statement = "Validates app.updates.check input and output around the Main update service."
    calls = [ref.component("main_process").operation("check_updates")]
    preserves = [
        ref.invariant("orpc_zod_validation"),
        ref.invariant("renderer_orpc_only"),
    ]
}

ael.Operation(ref.component("main_process"), "register_workspace") {
    title = "Register local workspace"
    statement = "Resolves the Git root, reads origin metadata, and persists the workspace through SQLite."
    calls = [ref.component("sqlite_drizzle").operation("save_workspace")]
    post = ["Existing repositories update lastOpenedAt instead of creating a duplicate row."]
    errors = {
        NotAGitRepositoryError = "Path, directory, and Git checks fail before any persistence occurs."
    }
    preserves = [ref.invariant("workspace_read_only")]
}

ael.Operation(ref.component("main_process"), "watch_workspace") {
    title = "Relay workspace watch"
    statement = "Opens the UtilityProcess watcher stream and relays debounced events to the active subscription."
    preserves = [
        ref.invariant("watcher_debounce_window"),
        ref.invariant("workspace_read_only"),
    ]
}

ael.Operation(ref.component("main_process"), "schedule_update_check") {
    title = "Schedule update checks"
    statement = "Runs an immediate update check and repeats it every 24 hours until shutdown."
    calls = [ref.component("main_process").operation("check_updates")]
    preserves = [ref.invariant("workspace_read_only")]
}

ael.Operation(ref.component("main_process"), "check_updates") {
    title = "Check latest release"
    statement = "Reuses a fresh cached result or fetches the latest GitHub release and compares versions."
    calls = [ref.component("main_process").operation("fetch_latest_release")]
    preserves = [ref.invariant("workspace_read_only")]
}

ael.Operation(ref.component("main_process"), "fetch_latest_release") {
    title = "Fetch latest release"
    statement = "Requests the latest Archadia release with a timeout and returns update status without throwing."
    effects = ["io"]
    post = ["Malformed or failed responses become a check-failed result."]
    preserves = [ref.invariant("workspace_read_only")]
}

ael.Operation(ref.component("keychain_vault"), "get_auth_status") {
    title = "Resolve auth status"
    statement = "Reads stored PAT state, probes gh CLI, and reports the active method without tokens."
    calls = [
        ref.component("sqlite_drizzle").operation("read_encrypted_pat"),
        ref.component("keychain_vault").operation("probe_gh_cli"),
    ]
    preserves = [
        ref.invariant("tokens_never_to_renderer"),
        ref.invariant("keyring_memory_fallback"),
    ]
}

ael.Operation(ref.component("keychain_vault"), "get_access_token") {
    title = "Resolve access token"
    statement = "Returns the stored PAT first or probes the gh CLI token on demand when no PAT exists."
    calls = [
        ref.component("sqlite_drizzle").operation("read_encrypted_pat"),
        ref.component("keychain_vault").operation("probe_gh_cli"),
    ]
    preserves = [
        ref.invariant("gh_cli_token_reuse"),
        ref.invariant("tokens_never_plaintext"),
        ref.invariant("keyring_memory_fallback"),
    ]
}

ael.Operation(ref.component("keychain_vault"), "probe_gh_cli") {
    title = "Probe gh CLI token"
    statement = "Executes gh auth token for github.com on demand and never persists the returned token."
    effects = ["io"]
    preserves = [
        ref.invariant("gh_cli_token_reuse"),
        ref.invariant("tokens_never_plaintext"),
    ]
}

ael.Operation(ref.component("sqlite_drizzle"), "save_workspace") {
    title = "Persist workspace row"
    statement = "Inserts a workspace or updates its lastOpenedAt timestamp inside userData SQLite."
    writes = [ref.component("sqlite_drizzle").state("user_data_db")]
    preserves = [ref.invariant("workspace_read_only")]
}

ael.Operation(ref.component("sqlite_drizzle"), "read_encrypted_pat") {
    title = "Read encrypted PAT"
    statement = "Reads the encrypted PAT ciphertext from app metadata in userData SQLite."
    reads = [ref.component("sqlite_drizzle").state("user_data_db")]
    preserves = [
        ref.invariant("tokens_never_plaintext"),
        ref.invariant("workspace_read_only"),
    ]
}

ael.Operation(ref.component("sqlite_drizzle"), "save_github_cache") {
    title = "Persist GitHub cache"
    statement = "Replaces cached issues and pull requests with ETags inside SQLite transactions."
    writes = [ref.component("sqlite_drizzle").state("user_data_db")]
    preserves = [ref.invariant("workspace_read_only")]
}

ael.Operation(ref.component("sqlite_drizzle"), "read_github_cache") {
    title = "Read GitHub cache"
    statement = "Reads cached issues, pull requests, and sync status for a workspace from SQLite."
    reads = [ref.component("sqlite_drizzle").state("user_data_db")]
    preserves = [ref.invariant("workspace_read_only")]
}

ael.Operation(ref.component("github_sync"), "sync_workspace") {
    title = "Sync workspace GitHub items"
    statement = "Fetches issues and pull requests with ETag caching, deduplicates in-flight syncs, and records status."
    calls = [
        ref.component("github_sync").operation("fetch_issues_and_pulls"),
        ref.component("sqlite_drizzle").operation("save_github_cache"),
    ]
    post = ["Rate-limit and offline failures keep previously cached items intact."]
    preserves = [
        ref.invariant("workspace_read_only"),
        ref.invariant("read_only_github_scopes"),
    ]
}

ael.Operation(ref.component("github_sync"), "fetch_issues_and_pulls") {
    title = "Fetch GitHub resources"
    statement = "Requests issues and pull requests with conditional ETags, timeouts, and rate-limit tracking."
    calls = [ref.component("keychain_vault").operation("get_access_token")]
    effects = ["io"]
    preserves = [
        ref.invariant("read_only_github_scopes"),
        ref.invariant("workspace_read_only"),
    ]
}

ael.Operation(ref.component("github_sync"), "list_workspace_items") {
    title = "List cached GitHub items"
    statement = "Returns cached issues, pull requests, and sync status for a workspace."
    calls = [ref.component("sqlite_drizzle").operation("read_github_cache")]
    preserves = [ref.invariant("workspace_read_only")]
}

ael.Operation(ref.component("utility_process"), "watch_workspace") {
    interface = ref.interface("worker_main_rpc")
    title = "Watch workspace paths"
    statement = "Watches .ael, ADR, and .git/HEAD paths with @parcel/watcher and emits debounced event kinds."
    effects = ["io"]
    preserves = [
        ref.invariant("watcher_debounce_window"),
        ref.invariant("worker_process_isolation"),
        ref.invariant("no_local_tcp_ports"),
    ]
}

# ---------------------------------------------------------------------------
# Flows
# ---------------------------------------------------------------------------

ael.Flow("workspace_registration") {
    mode = "pipeline"
    trigger = "User submits a local repository path from the Renderer."
    title = "Workspace registration"
    statement = "Flows a Renderer registration request through validated oRPC into Main normalization and SQLite persistence."
    steps = [
        ref.component("renderer_fsd").operation("register_workspace"),
        ref.component("orpc_bridge").operation("workspace_register"),
        ref.component("main_process").operation("register_workspace"),
        ref.component("sqlite_drizzle").operation("save_workspace"),
    ]
    preserves = [
        ref.invariant("renderer_orpc_only"),
        ref.invariant("orpc_zod_validation"),
        ref.invariant("workspace_read_only"),
    ]
}

ael.Flow("workspace_watch_stream") {
    mode = "pipeline"
    trigger = ref.component("renderer_fsd").operation("consume_workspace_watch")
    title = "Workspace watch stream"
    statement = "Streams debounced UtilityProcess file watch events through Main and oRPC to the Renderer subscription."
    steps = [
        ref.component("renderer_fsd").operation("consume_workspace_watch"),
        ref.component("orpc_bridge").operation("workspace_watch_stream"),
        ref.component("main_process").operation("watch_workspace"),
        ref.component("utility_process").operation("watch_workspace"),
        "Main relays debounced watch event kinds to the Renderer event iterator.",
    ]
    preserves = [
        ref.invariant("watcher_debounce_window"),
        ref.invariant("worker_process_isolation"),
        ref.invariant("no_local_tcp_ports"),
        ref.invariant("workspace_read_only"),
    ]
}

ael.Flow("github_auth_resolution") {
    mode = "pipeline"
    trigger = ref.component("renderer_fsd").operation("resolve_github_auth")
    title = "GitHub auth resolution"
    statement = "Resolves GitHub authentication status from stored PAT ciphertext and on-demand gh CLI token probes."
    steps = [
        ref.component("renderer_fsd").operation("resolve_github_auth"),
        ref.component("orpc_bridge").operation("auth_status"),
        ref.component("keychain_vault").operation("get_auth_status"),
        ref.component("sqlite_drizzle").operation("read_encrypted_pat"),
        ref.component("keychain_vault").operation("probe_gh_cli"),
    ]
    preserves = [
        ref.invariant("tokens_never_to_renderer"),
        ref.invariant("tokens_never_plaintext"),
        ref.invariant("gh_cli_token_reuse"),
        ref.invariant("keyring_memory_fallback"),
        ref.invariant("orpc_zod_validation"),
    ]
}

ael.Flow("github_issue_pr_sync") {
    mode = "pipeline"
    trigger = "Scheduled sync timer or a Renderer github.sync request."
    title = "GitHub issue and PR sync"
    statement = "Syncs GitHub issues and pull requests into SQLite cache and serves them through oRPC to the Renderer."
    steps = [
        ref.component("github_sync").operation("sync_workspace"),
        ref.component("keychain_vault").operation("get_access_token"),
        ref.component("sqlite_drizzle").operation("read_encrypted_pat"),
        ref.component("keychain_vault").operation("probe_gh_cli"),
        ref.component("github_sync").operation("fetch_issues_and_pulls"),
        "GitHub REST API returns issues and pull requests for the workspace repository.",
        ref.component("sqlite_drizzle").operation("save_github_cache"),
        ref.component("sqlite_drizzle").operation("read_github_cache"),
        ref.component("github_sync").operation("list_workspace_items"),
        ref.component("orpc_bridge").operation("list_github_items"),
        ref.component("renderer_fsd").operation("request_github_items"),
    ]
    preserves = [
        ref.invariant("orpc_zod_validation"),
        ref.invariant("renderer_orpc_only"),
        ref.invariant("workspace_read_only"),
        ref.invariant("read_only_github_scopes"),
    ]
}

ael.Flow("update_check") {
    mode = "pipeline"
    trigger = "24-hour scheduler tick or a Renderer app.updates.check query."
    title = "Update check"
    statement = "Checks the latest GitHub release from Main and serves cached update status through oRPC to the Renderer."
    steps = [
        ref.component("main_process").operation("schedule_update_check"),
        ref.component("renderer_fsd").operation("request_update_status"),
        ref.component("orpc_bridge").operation("updates_check"),
        ref.component("main_process").operation("check_updates"),
        ref.component("main_process").operation("fetch_latest_release"),
        "GitHub Releases API returns tag_name and html_url, or the service caches check-failed.",
    ]
    preserves = [
        ref.invariant("orpc_zod_validation"),
        ref.invariant("renderer_orpc_only"),
        ref.invariant("workspace_read_only"),
    ]
}
