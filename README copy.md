# NixKube

Linux • Kubernetes • DevOps • SRE — practical tutorials, troubleshooting guides,
command references, and hands-on labs for people who run production systems.

## Structure

- `index.html` — homepage (single self-contained file, no build step)
- `CNAME` — custom domain config for GitHub Pages (nixkube.com)

## Local preview

Just open `index.html` in a browser, or serve it locally:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploying

This repo is set up for **GitHub Pages**:

1. Push to the `main` branch.
2. In the repo settings → Pages, set the source to `main` / root.
3. GitHub Pages will pick up the `CNAME` file and serve the site at `nixkube.com`
   once DNS is pointed at GitHub Pages (see below).

### DNS (at your domain registrar)

Add these records for `nixkube.com`:

| Type  | Name | Value               |
|-------|------|----------------------|
| A     | @    | 185.199.108.153      |
| A     | @    | 185.199.109.153      |
| A     | @    | 185.199.110.153      |
| A     | @    | 185.199.111.153      |
| CNAME | www  | nixkube.github.io    |

HTTPS is provisioned automatically by GitHub once DNS resolves — this can take
a few minutes to a few hours.
