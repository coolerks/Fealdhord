# 使用与 Release 相同的 Linux 二进制，构建时不执行目标平台程序。
ARG BASE_IMAGE=alpine:3.23
FROM --platform=$BUILDPLATFORM ${BASE_IMAGE} AS files
RUN mkdir -p /rootfs/data /rootfs/tmp && chown 10001:10001 /rootfs/data /rootfs/tmp && chmod 700 /rootfs/data /rootfs/tmp

FROM scratch
ARG TARGETARCH
COPY --from=files /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
COPY --from=files /rootfs/ /
COPY --chmod=0755 bin/server/Fealdhord-server-linux-${TARGETARCH} /fealdhord-server
ENV FEALDHORD_DATA_DIR=/data WAILS_SERVER_HOST=0.0.0.0 HOME=/data
USER 10001:10001
EXPOSE 8080
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 CMD ["/fealdhord-server","healthcheck"]
ENTRYPOINT ["/fealdhord-server"]
