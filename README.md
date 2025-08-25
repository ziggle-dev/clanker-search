# clanker-search

A powerful search tool for Clanker that provides fast file and text searching with glob patterns and regex support, similar to ripgrep.

## Features

- **Fast Pattern Matching**: Search for text patterns using regular expressions or literal strings
- **Glob Support**: Filter files using glob patterns (e.g., `*.{ts,tsx,js,jsx}`)
- **Flexible Search Options**: Case-insensitive search, context lines, file-only mode
- **Smart Defaults**: Automatically excludes `node_modules`, `dist`, and `.git` directories
- **Statistics**: Optional search statistics including files searched and time elapsed
- **Multiple Output Formats**: Detailed matches or simple file listing

## Installation

This tool is available through the Clanker registry. Install it using:

```bash
clanker install search
```

## Usage

### Basic Search

Search for a pattern in the current directory:

```bash
clanker search --pattern "TODO"
```

### Search in Specific Files

Search only in TypeScript files:

```bash
clanker search --pattern "import.*React" --glob "*.{ts,tsx}"
```

### Search in Specific Directory

Search in a specific directory:

```bash
clanker search --pattern "function" --path "./src"
```

### Case-Insensitive Search

Perform case-insensitive matching:

```bash
clanker search --pattern "error" --ignoreCase
```

### Show Context Lines

Display context lines around matches:

```bash
clanker search --pattern "bug" --context 2
```

### Files-Only Mode

Show only file names containing matches (no content):

```bash
clanker search --pattern "config" --filesOnly
```

### Literal String Search

Search for literal strings (no regex interpretation):

```bash
clanker search --pattern "config.json" --literal
```

### Exclude Patterns

Exclude specific paths or patterns:

```bash
clanker search --pattern "test" --exclude "**/tests/**,**/*.spec.ts"
```

### Show Statistics

Display search statistics:

```bash
clanker search --pattern "TODO" --stats
```

## Arguments

| Argument | Type | Required | Default | Description |
|----------|------|----------|---------|-------------|
| `pattern` | string | Yes | - | The search pattern (supports regex) |
| `path` | string | No | `.` | Directory or file path to search in |
| `glob` | string | No | `**/*` | Glob pattern to filter files |
| `ignoreCase` | boolean | No | `false` | Case-insensitive search |
| `filesOnly` | boolean | No | `false` | Only show matching file names |
| `regex` | boolean | No | `true` | Treat pattern as regular expression |
| `literal` | boolean | No | `false` | Treat pattern as literal string |
| `context` | number | No | `0` | Number of context lines to show |
| `exclude` | string | No | `""` | Glob patterns to exclude (comma-separated) |
| `hidden` | boolean | No | `false` | Include hidden files |
| `stats` | boolean | No | `false` | Show search statistics |
| `maxResults` | number | No | `1000` | Maximum number of results to show |

## Examples

### Find React Component Imports

```bash
clanker search --pattern "import.*from.*react" --glob "*.{tsx,jsx}"
```

### Search for Multiple Patterns

Using regex alternation:

```bash
clanker search --pattern "TextInput|InputBox|UserInput|input.*component" --path "./src" --glob "*.{ts,tsx}"
```

### Find TODO Comments with Context

```bash
clanker search --pattern "TODO|FIXME|HACK" --context 1 --ignoreCase
```

### Search in Hidden Files

```bash
clanker search --pattern "apiKey" --hidden
```

### Complex Search with Multiple Options

```bash
clanker search \
  --pattern "console\.(log|error|warn)" \
  --path "./src" \
  --glob "*.{js,ts,jsx,tsx}" \
  --exclude "**/tests/**,**/node_modules/**" \
  --context 2 \
  --stats
```

### Find Files by Name Pattern

```bash
clanker search --pattern "config" --filesOnly --glob "*.json"
```

## Output Format

### Standard Output

Shows file paths with line numbers and matched content:

```
src/components/Button.tsx:
  15:3: import React from 'react';
  42:8: const Button: React.FC<Props> = ({ children }) => {

src/components/Input.tsx:
  8:3: import React from 'react';
```

### Files-Only Output

Lists only the file paths containing matches:

```
src/components/Button.tsx
src/components/Input.tsx
src/utils/validators.ts

Found 3 files
```

### With Statistics

Adds performance metrics at the end:

```
--- Search Statistics ---
Files searched: 156
Files with matches: 12
Total matches: 47
Time elapsed: 123ms
```

## Performance Tips

1. **Use Specific Globs**: Narrow down the search scope with specific glob patterns
2. **Exclude Unnecessary Paths**: Use `--exclude` to skip irrelevant directories
3. **Limit Results**: Use `--maxResults` for large codebases
4. **Files-Only Mode**: Use `--filesOnly` when you only need to know which files contain matches

## Regex Examples

| Pattern | Description |
|---------|-------------|
| `^import` | Lines starting with "import" |
| `TODO:.*` | TODO comments with descriptions |
| `\bfunction\s+\w+` | Function declarations |
| `https?://` | HTTP(S) URLs |
| `\d{3}-\d{3}-\d{4}` | Phone numbers (XXX-XXX-XXXX) |
| `[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}` | Email addresses |

## Glob Pattern Examples

| Pattern | Matches |
|---------|---------|
| `*.js` | All JavaScript files |
| `**/*.ts` | All TypeScript files recursively |
| `*.{js,ts}` | JavaScript and TypeScript files |
| `src/**/*.tsx` | All TSX files under src |
| `**/test*.js` | All JS files starting with "test" |
| `!**/*.spec.ts` | Exclude test spec files |

## Troubleshooting

### No Results Found

- Check your pattern syntax (especially regex escaping)
- Verify the search path exists
- Ensure glob pattern matches your files
- Try with `--ignoreCase` for case-insensitive search
- Check if files are excluded by default patterns

### Pattern Errors

- Use `--literal` for patterns with special regex characters
- Escape regex special characters: `\.`, `\*`, `\+`, `\?`, etc.
- Test your regex pattern in a regex tester first

### Performance Issues

- Narrow search scope with specific paths and globs
- Exclude large directories like `node_modules`
- Use `--maxResults` to limit output
- Consider `--filesOnly` for initial discovery

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests on GitHub.

## Support

For issues or questions, please visit the [GitHub repository](https://github.com/james/clanker-search).