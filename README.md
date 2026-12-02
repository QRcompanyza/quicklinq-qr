# Quicklinq

**Live:** https://quicklinq.qrco.co.za

Free QR codes that don't expire. Make codes for links, email, phone, WhatsApp, Wi-Fi and map locations, add a logo, and download PNG, SVG or PDF. It can also scan QR codes.

## Running it

Static site, no build step. Serve the folder, for example:

```
python3 -m http.server 5181
```

Then open http://localhost:5181.

## Third-party code

These libraries are bundled in `vendor/`, each under its own licence:

- [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0), QR scanning
- [jsPDF](https://github.com/parallax/jsPDF) 2.5.1 (MIT), PDF export
- [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT), QR generation

"QR Code" is a registered trademark of DENSO WAVE INCORPORATED.

## Why I made it

I make QR codes all the time for branding and workflows. Many QR websites make codes that stop working unless you keep paying, and that isn't fair. With Quicklinq I can make a QR code anywhere, never pay for it, and never worry about it expiring. Downloads are PNG or SVG, so the codes work in professional settings too, free for anyone.

These are tools I use every day. I put them on web addresses I can remember, so I can reach them from anywhere, on any device, for free. I don't think I should pay subscriptions for things I can make myself, and I'm happy to share them. They're web apps, not native apps, so anyone can use them. Small utilities, big difference. Each has a "Pay it forward" button in case anyone wants to help keep the lights on.

## Known gaps

- None noted yet.

## How it was built

Built by Kyle Ludwick with Claude Code (Anthropic's AI coding tool).

This is a public copy of a private working repository, made for my portfolio. Day-to-day work happens in the private repo.
