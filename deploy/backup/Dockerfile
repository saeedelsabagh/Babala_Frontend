FROM rclone/rclone:latest AS rclone
FROM mysql:8.4
USER root
RUN microdnf install -y gzip findutils coreutils util-linux && microdnf clean all
COPY --from=rclone /usr/local/bin/rclone /usr/local/bin/rclone
COPY deploy/backup/backup.sh /opt/babala/backup.sh
RUN chmod 700 /opt/babala/backup.sh
ENTRYPOINT ["bash", "/opt/babala/backup.sh"]
CMD ["loop"]
