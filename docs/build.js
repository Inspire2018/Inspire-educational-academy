const fs = require('fs');
const path = require('path');

const docsDir = __dirname;
const outputFile = path.join(docsDir, 'user_manual.md');

// Get all files starting with numbers (00 to 29)
const files = fs.readdirSync(docsDir)
  .filter(f => f.match(/^\d{2}_.*\.md$/))
  .sort();

console.log(`Found ${files.length} chapters to compile.`);

let combinedContent = '';

for (const file of files) {
  const content = fs.readFileSync(path.join(docsDir, file), 'utf8');
  // Add the content and a page break
  combinedContent += content + '\n\n<div style="page-break-after: always;"></div>\n\n';
  console.log(`Added ${file}`);
}

fs.writeFileSync(outputFile, combinedContent);
console.log(`Successfully generated ${outputFile}`);
