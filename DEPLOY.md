# EcoTrace — Deploy & Submit checklist

Everything below is fast. Do them in order.

## 1. Add your Gemini API key (2 min)
1. Get a free key: https://aistudio.google.com/apikey
2. Open `public/config.js` and replace `PASTE_YOUR_KEY_HERE` with your key.
   (This file is gitignored — it will NOT go to GitHub.)
3. (Recommended) In Google Cloud Console → APIs & Services → Credentials → your key →
   **Application restrictions → HTTP referrers**, add your Firebase domain so the key
   only works from your live site.

## 2. Deploy to Firebase Hosting (5 min)
Run these in the `ecotrace` folder. The login step opens a browser.

```bash
firebase login          # type:  ! firebase login   in Claude Code so it runs here
firebase init hosting   # → Use existing/create project, public dir = "public",
                        #   single-page app = Yes, overwrite index.html = NO
firebase deploy         # → prints your live URL
```

Tip: if you already have a project, skip `init` and just set it:
```bash
firebase use --add
firebase deploy
```

## 3. Push to GitHub (5 min)
```bash
git init
git add .
git commit -m "EcoTrace — AI carbon coach for PromptWars"
# create an EMPTY public repo on github.com named "ecotrace", then:
git remote add origin https://github.com/<you>/ecotrace.git
git branch -M main
git push -u origin main
```
Confirm `public/config.js` is NOT in the repo (it's gitignored).

## 4. LinkedIn post
Open `LINKEDIN_POST.md`, paste your live URL + repo URL, attach a screen recording
of the demo loop, and post.

## 5. Submit on Hack2skill
Paste: live URL + GitHub URL + LinkedIn post URL.

---
### The 60-second demo to record
1. Type a lifestyle sentence → watch AI estimate appear
2. Show the dashboard (total, rating, donut, trend)
3. Go to Actions → tick a couple → watch CO₂-saved counter pop + streak rise
4. Back to dashboard → show the AI weekly insight
