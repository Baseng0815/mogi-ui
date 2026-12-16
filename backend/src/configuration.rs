use std::env;

pub(super) fn listen_address() -> String {
    env::var("MOGI_LISTEN_ADDRESS")
        .ok()
        .filter(|address| !address.is_empty())
        .unwrap_or_else(|| "127.0.0.1:3000".into())
}
