# Security

If you believe you have found a vulnerability in Python Robot Race, please report it privately. Do not open a public issue for security reports.

Use GitHub’s **private vulnerability reporting** on this repository:

1. Open the repository’s **Security** tab.
2. Choose **Report a vulnerability**.
3. Describe the issue, affected files, and how to reproduce it.

If that form is not available, use GitHub’s UI for the repository to contact the owner through a private channel GitHub provides, rather than posting exploit details in a public issue.

This project is a local browser game. Typical reports that are useful here include:

- Unexpected execution or data exposure beyond the player’s own browser storage
- Issues in `server.py` if the helper is run as documented
- Supply-chain or integrity concerns around how the page loads Pyodide

Please give a reasonable time to respond before any public disclosure.
