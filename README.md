# ImmutableType Stacks Chrome Extension

A privacy-first bookmark manager Chrome extension with local storage and Web3 integration readiness.

## Features

- **Local-only storage** - Your bookmarks never leave your device
- **One-click bookmarking** - Save articles and web pages instantly  
- **Copy-to-clipboard export** - Export your data anytime in JSON format
- **Clean, fast interface** - Built with Manifest V3 for optimal performance
- **Web3 ready** - Prepared for future ImmutableType platform integration

## Installation

### From Chrome Web Store (Recommended)
*Coming soon - currently under review*

### Developer Installation
1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked" and select the extension folder
5. The ImmutableType Stacks icon will appear in your extensions bar

## Usage

1. **Save a bookmark**: Click the extension icon on any webpage
2. **View saved items**: Click the icon to see your bookmark queue
3. **Export data**: Use the "Copy to Clipboard" button to export as JSON
4. **Clear queue**: Remove individual items or clear all

## Privacy

This extension is designed with privacy as the core principle:
- All data stored locally in your browser
- No external servers or data transmission
- No tracking or analytics
- Open source for transparency

## Technical Details

- **Manifest Version**: 3 (latest Chrome extension standard)
- **Storage**: Chrome's local storage API
- **Architecture**: Vanilla JavaScript, no external dependencies
- **Permissions**: Active tab access only

## Development

To modify or contribute:

```bash
git clone https://github.com/ImmutableType/immutabletype-stacks-chrome-extension.git
cd immutabletype-stacks-chrome-extension
# Make changes and test via chrome://extensions/
