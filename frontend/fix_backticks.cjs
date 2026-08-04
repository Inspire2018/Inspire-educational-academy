const fs = require('fs');
const path = require('path');

function replaceBackticks(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      replaceBackticks(fullPath);
    } else if (fullPath.endsWith('.ts') || fullPath.endsWith('.tsx')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      if (content.includes('\\`')) {
        content = content.replace(/\\`/g, '`');
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log('Fixed', fullPath);
      }
    }
  }
}

const frontendDir = path.join(__dirname, 'src', 'features', 'academics');
replaceBackticks(frontendDir);
