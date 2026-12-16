mod api;
mod configuration;

use axum::serve;
use std::io;
use tokio::net::TcpListener;
use tracing::info;
use tracing_subscriber::fmt;

#[tokio::main]
async fn main() -> io::Result<()> {
    fmt().init();
    let listener = TcpListener::bind(configuration::listen_address()).await?;
    info!("listening on http://{}", listener.local_addr()?);
    serve(listener, api::router()).await
}
