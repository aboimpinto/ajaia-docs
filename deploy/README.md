# Release and deployment

Local reviewers only need the [Docker Compose instructions](../README.md). The following process is for maintainers of the hosted instance.

## Continuous integration

Pull requests, application changes on `main` and release tags trigger [GitHub Actions](../.github/workflows/verify.yml). The workflow provisions PostgreSQL 16, runs the Reqnroll HTTP scenarios, checks the TypeScript client and runs Vitest. It builds one Linux container from the Dockerfile. Playwright then drives Chromium against that container with a separate CI database. On failure the workflow keeps a short-lived browser report.

## Continuous deployment

With a reviewed commit on `main`, create a new semantic version tag. Choose a version higher than the last release. This example publishes to production.

```sh
git tag AjaiaDocs-v1.0.16
git push origin AjaiaDocs-v1.0.16
```

1. After verification, GitHub Actions passes the **same** container image to a deployment job restricted to release tags. That job pushes the version to `ghcr.io/aboimpinto/ajaia-docs` using the job token.
2. Over SSH, the job supplies the release tag, image digest and short-lived registry credentials to [receive.sh](receive.sh). The receiver pulls the digest from the fixed package, gives it a local version tag and runs [run.sh](run.sh).
3. A candidate starts on a random loopback port and applies any pending migrations. Its health check must reach PostgreSQL. Only then does the script stop the current Ajaia container and start the new one on `127.0.0.1:3026`.
4. A failed local cutover restores the previous container. A successful local cutover removes the old container and keeps its tagged image. The workflow checks the public health endpoint and HTML separately. Failure of a public check requires investigation and does not automatically revert the database.

The cutover can briefly interrupt traffic. Use backward-compatible migrations and back up the database before schema changes. The release script never rolls back a schema. Once Markdown documents exist, use version 1.0.5 or newer because older clients cannot read that content format. Version 1.0.8 widens the file type field to four characters. Keep version 1.0.8 or newer once Word documents exist so that downloads retain their format.

## One-time host configuration

- On the existing AWS Linux host, install Docker, Nginx, Certbot and PostgreSQL 16. Reserve a separate database and a non-superuser login that owns only that database. Confirm that the container can reach PostgreSQL through `host.docker.internal`. Keep the live connection string on the host.
- Create a root-owned `/opt/ajaia-docs` directory. Install both shell scripts there with mode 700. Keep a mode 600 `app.env` containing one `ConnectionStrings__Docs` value in Npgsql format. For example, use `Host=host.docker.internal;Database=ajaia_docs;Username=ajaia_app;Password=<generated-on-host>` as the value. The scripts are installed by the host administrator. Reinstall them explicitly after reviewing script changes.
- Point the hostname to the server. Enable [the HTTP block](ajaia.http.conf), create the ACME webroot and obtain a certificate using Certbot webroot mode. Switch to [the HTTPS block](ajaia.conf) after issuance. Only `/api/documents/import` allows 6 MB for the 5 MB Word file and multipart overhead. Other API requests retain the 1 MB limit. Apply this change on existing hosts before the Word release. Validate with `sudo nginx -t` before each reload. Install the recording separately at `/var/www/ajaia-docs/walkthrough.mp4`.
- Generate an app-specific Ed25519 key pair. Prefix its public key entry in the deploy user's authorized keys with `restrict,command="sudo -n /opt/ajaia-docs/receive.sh"`. Permit that command via sudo. The SSH key only invokes the receiver. It cannot open an interactive shell.
- In GitHub, configure a `production` environment restricted to `AjaiaDocs-v*` tags. Set variables `AWS_HOST`, `AWS_SSH_USER` and `AWS_HOST_KEY` (the verified server key type and public key, without the hostname). Store the app-specific private key in the environment secret `AWS_SSH_PRIVATE_KEY`. No production database password is required in GitHub.

## Verification and rollback

```sh
curl -fsS https://ajaia.aboimpinto.cloud-ip.cc/api/health
curl -fsS https://ajaia.aboimpinto.cloud-ip.cc/
```

Inspect the release job, then open a saved document and verify its sharing settings. On the server, inspect `sudo docker logs --tail 100 ajaia-docs`. To revert the application, check the locally retained tags with `sudo docker image ls ajaia-docs`. Choose a known-good release compatible with the current schema and stored file formats. For example, to roll back from 1.0.15 to 1.0.14 if that image is available, run `sudo /opt/ajaia-docs/run.sh AjaiaDocs-v1.0.14`. An unrelated container or occupied port must be left alone.
