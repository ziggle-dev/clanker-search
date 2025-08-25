import { createTool, ToolCategory, ToolCapability } from '@ziggler/clanker';
import * as fs from 'fs/promises';
import * as path from 'path';
import fastGlob from 'fast-glob';
import { minimatch } from 'minimatch';

interface SearchResult {
  file: string;
  line: number;
  column: number;
  text: string;
  match: string;
}

interface SearchStats {
  filesSearched: number;
  filesMatched: number;
  totalMatches: number;
  elapsedMs: number;
}

export default createTool()
  .id('search')
  .name('Search')
  .description('Fast file and text searching with glob patterns and regex support, similar to ripgrep')
  .category(ToolCategory.FileSystem)
  .capabilities(ToolCapability.FileRead)
  .tags('search', 'grep', 'find', 'glob', 'regex', 'text', 'files')
  
  // Arguments
  .stringArg('pattern', 'The search pattern (supports regex)', { required: true })
  .stringArg('path', 'Directory or file path to search in', { default: '.' })
  .stringArg('glob', 'Glob pattern to filter files (e.g., "*.{ts,tsx,js,jsx}")', { default: '**/*' })
  .booleanArg('ignoreCase', 'Case-insensitive search', { default: false })
  .booleanArg('filesOnly', 'Only show matching file names, not content', { default: false })
  .booleanArg('regex', 'Treat pattern as a regular expression', { default: true })
  .booleanArg('literal', 'Treat pattern as literal string (overrides regex)', { default: false })
  .numberArg('context', 'Number of context lines to show', { default: 0 })
  .stringArg('exclude', 'Glob pattern to exclude files', { default: '' })
  .booleanArg('hidden', 'Include hidden files', { default: false })
  .booleanArg('stats', 'Show search statistics', { default: false })
  .numberArg('maxResults', 'Maximum number of results to show', { default: 1000 })
  
  .examples([
    {
      description: 'Search for "TODO" in all TypeScript files',
      arguments: { pattern: 'TODO', glob: '*.ts' }
    },
    {
      description: 'Find all React component imports',
      arguments: { pattern: 'import.*React', glob: '*.{tsx,jsx}' }
    },
    {
      description: 'Case-insensitive search for "error" with context',
      arguments: { pattern: 'error', ignoreCase: true, context: 2 }
    },
    {
      description: 'Find files containing specific text pattern',
      arguments: { pattern: 'TextInput|InputBox|UserInput', path: './src', glob: '*.{ts,tsx}' }
    },
    {
      description: 'Literal string search (no regex)',
      arguments: { pattern: 'config.json', literal: true }
    },
    {
      description: 'Search excluding node_modules and dist',
      arguments: { pattern: 'import', exclude: '**/node_modules/**,**/dist/**' }
    }
  ])
  
  .execute(async (args, context) => {
    const startTime = Date.now();
    const results: SearchResult[] = [];
    const stats: SearchStats = {
      filesSearched: 0,
      filesMatched: 0,
      totalMatches: 0,
      elapsedMs: 0
    };
    
    // Type cast all arguments at the beginning
    const pattern = args.pattern as string;
    const searchPathArg = args.path as string;
    const globPattern = args.glob as string;
    const ignoreCase = args.ignoreCase as boolean;
    const filesOnly = args.filesOnly as boolean;
    const regex = args.regex as boolean;
    const literal = args.literal as boolean;
    const contextLines = args.context as number;
    const exclude = args.exclude as string;
    const hidden = args.hidden as boolean;
    const showStats = args.stats as boolean;
    const maxResults = args.maxResults as number;
    
    try {
      // Resolve the search path
      const searchPath = path.resolve(searchPathArg);
      
      // Check if path exists
      try {
        await fs.access(searchPath);
      } catch {
        return {
          success: false,
          error: `Path does not exist: ${searchPath}`
        };
      }
      
      // Prepare the search pattern
      let searchRegex: RegExp;
      
      if (literal) {
        // Escape special regex characters for literal search
        const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        searchRegex = new RegExp(escaped, ignoreCase ? 'gi' : 'g');
      } else if (regex) {
        try {
          searchRegex = new RegExp(pattern, ignoreCase ? 'gi' : 'g');
        } catch (e) {
          return {
            success: false,
            error: `Invalid regex pattern: ${pattern}`
          };
        }
      } else {
        // Simple string search
        searchRegex = new RegExp(pattern, ignoreCase ? 'gi' : 'g');
      }
      
      // Get list of files to search
      const isFile = (await fs.stat(searchPath)).isFile();
      let files: string[] = [];
      
      if (isFile) {
        files = [searchPath];
      } else {
        // Build glob options
        const globIgnore: string[] = ['**/node_modules/**', '**/dist/**', '**/.git/**'];
        
        // Add custom exclude patterns
        if (exclude) {
          const excludePatterns = exclude.split(',').map((p: string) => p.trim());
          globIgnore.push(...excludePatterns);
        }
        
        // Get files matching glob pattern
        files = await fastGlob(globPattern, {
          cwd: searchPath,
          absolute: true,
          onlyFiles: true,
          dot: hidden,
          ignore: globIgnore
        });
      }
      
      // Search through files
      for (const file of files) {
        if (results.length >= maxResults) {
          break;
        }
        
        stats.filesSearched++;
        
        try {
          const content = await fs.readFile(file, 'utf-8');
          const lines = content.split('\n');
          let fileHasMatch = false;
          
          if (filesOnly) {
            // Just check if file contains the pattern
            if (searchRegex.test(content)) {
              results.push({
                file,
                line: 0,
                column: 0,
                text: path.basename(file),
                match: ''
              });
              fileHasMatch = true;
            }
          } else {
            // Search line by line
            for (let lineNum = 0; lineNum < lines.length; lineNum++) {
              if (results.length >= maxResults) {
                break;
              }
              
              const line = lines[lineNum];
              searchRegex.lastIndex = 0; // Reset regex state
              
              let match;
              while ((match = searchRegex.exec(line)) !== null) {
                if (results.length >= maxResults) {
                  break;
                }
                
                const result: SearchResult = {
                  file,
                  line: lineNum + 1,
                  column: match.index + 1,
                  text: line.trim(),
                  match: match[0]
                };
                
                results.push(result);
                fileHasMatch = true;
                stats.totalMatches++;
                
                // Add context lines if requested
                if (contextLines > 0) {
                  // Add before context
                  for (let i = Math.max(0, lineNum - contextLines); i < lineNum; i++) {
                    results.push({
                      file,
                      line: i + 1,
                      column: 0,
                      text: lines[i].trim(),
                      match: '[context]'
                    });
                  }
                  
                  // Add after context
                  for (let i = lineNum + 1; i <= Math.min(lines.length - 1, lineNum + contextLines); i++) {
                    results.push({
                      file,
                      line: i + 1,
                      column: 0,
                      text: lines[i].trim(),
                      match: '[context]'
                    });
                  }
                }
                
                if (!searchRegex.global) break;
              }
            }
          }
          
          if (fileHasMatch) {
            stats.filesMatched++;
          }
        } catch (e) {
          // Skip files that can't be read (binary files, permissions, etc.)
          continue;
        }
      }
      
      stats.elapsedMs = Date.now() - startTime;
      
      // Format output
      let output = '';
      
      if (results.length === 0) {
        output = `No matches found for pattern "${pattern}"`;
        if (files.length === 0) {
          output += `\nNo files matched glob pattern "${globPattern}" in ${searchPath}`;
        } else {
          output += `\nSearched ${files.length} file${files.length === 1 ? '' : 's'}`;
        }
      } else {
        if (filesOnly) {
          // Simple file list output
          const uniqueFiles = [...new Set(results.map(r => r.file))];
          output = uniqueFiles.map(f => path.relative(process.cwd(), f)).join('\n');
          output += `\n\nFound ${uniqueFiles.length} file${uniqueFiles.length === 1 ? '' : 's'}`;
        } else {
          // Detailed match output
          let currentFile = '';
          for (const result of results) {
            const relativeFile = path.relative(process.cwd(), result.file);
            
            if (currentFile !== result.file) {
              if (currentFile !== '') {
                output += '\n';
              }
              output += `\n${relativeFile}:\n`;
              currentFile = result.file;
            }
            
            if (result.match === '[context]') {
              output += `  ${result.line}: ${result.text}\n`;
            } else {
              output += `  ${result.line}:${result.column}: ${result.text}\n`;
            }
          }
          
          if (results.length >= maxResults) {
            output += `\n\n(Showing first ${maxResults} results)`;
          }
        }
      }
      
      // Add statistics if requested
      if (showStats) {
        output += '\n\n--- Search Statistics ---';
        output += `\nFiles searched: ${stats.filesSearched}`;
        output += `\nFiles with matches: ${stats.filesMatched}`;
        if (!filesOnly) {
          output += `\nTotal matches: ${stats.totalMatches}`;
        }
        output += `\nTime elapsed: ${stats.elapsedMs}ms`;
      }
      
      return {
        success: true,
        output,
        data: {
          results,
          stats
        }
      };
      
    } catch (error) {
      return {
        success: false,
        error: `Search failed: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  })
  .build();