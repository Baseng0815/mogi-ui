use axum::Router;
use axum::routing::get;

pub(super) fn router() -> Router {
    Router::new().route("/api/health", get("ok"))
}

#[cfg(test)]
mod tests {
    use axum::body::{
        Body,
        to_bytes,
    };
    use axum::http::{
        Request,
        StatusCode,
    };
    use tower::ServiceExt;

    #[tokio::test]
    async fn health_reports_ok() {
        let request = Request::get("/api/health")
            .body(Body::empty())
            .expect("valid health request");
        let response = super::router()
            .oneshot(request)
            .await
            .expect("infallible router");
        assert_eq!(response.status(), StatusCode::OK);
        let body = to_bytes(response.into_body(), 2)
            .await
            .expect("at most two bytes");
        assert_eq!(body, "ok");
    }
}
