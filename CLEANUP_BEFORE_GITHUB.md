# FILES TO REMOVE BEFORE GITHUB PUBLICATION

This document lists every file/folder that should be deleted before pushing CloudShop to public GitHub.

---

## 🔴 CRITICAL - DELETE IMMEDIATELY

```bash
# Navigate to project
cd C:\Users\Asus\OneDrive\Desktop\cloudshop

# Delete files containing secrets
rm .env                          # AWS credentials, JWT secret
rm .env.aws                      # AWS configuration
rm cloudshop.pem                 # Private SSH key
rm .env.backup                   # Backup .env file (if exists)

# Verify they're deleted
ls -la | grep -E "\.env|\.pem|cloudshop-"
```

### Why Delete?
| File | Contains | Risk |
|------|----------|------|
| `.env` | AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, JWT_SECRET | Account compromise |
| `.env.aws` | AWS credentials and configuration | Account access |
| `cloudshop.pem` | EC2 SSH private key | Server breach |

---

## 🟠 HIGH PRIORITY - DELETE

```bash
# Build artifacts and archives
rm cloudshop-deploy.tgz
rm cloudshop-deploy-clean.tgz

# Temporary files
rm -rf tmp/
rm -rf temp/
rm -rf logs/

# Git-related temp files
rm -f .git/hooks/pre-commit.sample
```

---

## 🟡 MEDIUM PRIORITY - DELETE/IGNORE

```bash
# Dependencies (already in .gitignore but delete locally if huge)
rm -rf node_modules/             # Regenerated with npm install

# Cache files
rm -rf .next/
rm -rf .nuxt/
rm -rf coverage/
rm -rf .cache/
rm -rf __pycache__/
rm -rf .pytest_cache/
```

---

## ✅ KEEP THESE FILES

```
✅ .env.example                  # Template - safe placeholders only
✅ .gitignore                    # Security rules
✅ .gitignore_ENHANCED           # Can delete after moving to .gitignore
✅ backend/                      # Source code
✅ frontend/                     # Source code
✅ docker-compose.yml            # Uses env vars
✅ Dockerfile                    # No secrets
✅ package.json                  # Dependencies
✅ package-lock.json             # Lock file
✅ README.md                     # Documentation
✅ *.md files                    # Guides and documentation
✅ deploy-ec2.sh                 # Uses env vars
✅ jest.config.js                # Test config
✅ nginx.conf                    # Web server config
```

---

## 🧹 CLEANUP SCRIPT

Run this PowerShell script to safely clean up:

```powershell
# Set location
cd "C:\Users\Asus\OneDrive\Desktop\cloudshop"

# CRITICAL DELETIONS
Write-Host "🔴 Removing sensitive files..." -ForegroundColor Red
Remove-Item -Force .env -ErrorAction SilentlyContinue
Remove-Item -Force .env.aws -ErrorAction SilentlyContinue
Remove-Item -Force cloudshop.pem -ErrorAction SilentlyContinue
Remove-Item -Force .env.backup -ErrorAction SilentlyContinue

# HIGH PRIORITY DELETIONS
Write-Host "🟠 Removing build artifacts..." -ForegroundColor Yellow
Remove-Item -Force cloudshop-deploy.tgz -ErrorAction SilentlyContinue
Remove-Item -Force cloudshop-deploy-clean.tgz -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force tmp/ -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force temp/ -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force logs/ -ErrorAction SilentlyContinue

# MEDIUM PRIORITY DELETIONS
Write-Host "🟡 Removing cache and dependencies..." -ForegroundColor Yellow
Remove-Item -Recurse -Force node_modules/ -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force .next/ -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force coverage/ -ErrorAction SilentlyContinue

# Verification
Write-Host "`n✅ Cleanup complete! Remaining sensitive files:" -ForegroundColor Green
Get-ChildItem -Force | Where-Object {$_.Name -match "\.env|\.pem|\.key|cloudshop-deploy"}

Write-Host "`n📝 Next: Replace .gitignore with .gitignore_ENHANCED" -ForegroundColor Cyan
```

---

## 🔍 VERIFICATION CHECKLIST

After cleanup, verify no sensitive files remain:

```bash
# Check for exposed files
ls -la | grep -E "\.env|\.pem|\.key"
# Should return: (nothing)

# Check git staging
git status
git diff --cached
# Should NOT show: .env, *.pem, AWS keys

# Search entire directory for secrets
grep -r "AKIA" .                 # AWS key pattern
grep -r "sk_test_" .             # Stripe pattern
grep -r "-----BEGIN" .           # Private key pattern
```

All should return nothing or only matches in documentation.

---

## 📋 FINAL CHECKLIST

Before pushing to GitHub:

- [ ] Deleted `.env` file
- [ ] Deleted `cloudshop.pem` file
- [ ] Deleted `.env.aws` file
- [ ] Deleted archive files (*.tgz)
- [ ] Replaced `.gitignore` with enhanced version
- [ ] Kept `.env.example` (with placeholders only)
- [ ] Verified with `git status` - no secrets shown
- [ ] `npm install` works with .env.example
- [ ] Application starts successfully

---

## ⚠️ IMPORTANT NOTES

1. **Never re-add**: Once deleted, never add back to git
2. **Local only**: Keep `.env` locally only (in working directory, not git)
3. **Environment**: Use environment variables or GitHub Secrets instead
4. **Rotation**: After pushing, rotate all AWS credentials immediately
5. **Keys**: Generate new SSH keys for next deployment

---

## 🆘 IF YOU ACCIDENTALLY COMMITTED SECRETS

```bash
# Remove from git history (complex operation)
git rm --cached .env
git commit --amend -m "Remove .env file"
git push --force origin main

# OR use git-filter-branch or BFG Repo-Cleaner
# (Advanced - consult documentation)
```

**Prevention is better than cure** - use `.gitignore` properly from the start!
