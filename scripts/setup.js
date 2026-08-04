const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const run = (cmd, cwd = process.cwd()) => {
  console.log(`\n> Running: ${cmd} (in ${cwd})`);
  execSync(cmd, { stdio: 'inherit', cwd });
};

const setupEnv = (dir, template) => {
  const envPath = path.join(dir, '.env');
  const envExamplePath = path.join(dir, '.env.example');
  
  if (!fs.existsSync(envPath)) {
    if (fs.existsSync(envExamplePath)) {
      console.log(`Creating .env in ${dir} from .env.example...`);
      fs.copyFileSync(envExamplePath, envPath);
    } else {
      console.log(`Creating .env in ${dir} from template...`);
      fs.writeFileSync(envPath, template.trim() + '\n');
    }
  } else {
    console.log(`.env already exists in ${dir}`);
  }
};

console.log("=== Campus Management ERP Setup ===");

// 1. Setup Backend Env
setupEnv(path.join(__dirname, '../backend'), `
PORT=5000
DATABASE_URL=postgresql://postgres:postgrespassword@localhost:5432/campus_db?schema=public
REDIS_URL=redis://localhost:6379
JWT_SECRET=super_secure_jwt_secret_dev
JWT_REFRESH_SECRET=super_secure_jwt_refresh_secret_dev
NODE_ENV=development
API_BASE_URL=http://localhost:5000/api
FRONTEND_URL=http://localhost:5173
`);

// 2. Setup Frontend Env
setupEnv(path.join(__dirname, '../frontend'), `
VITE_API_URL=http://localhost:5000
`);

// 3. Wait for DB to be ready (naive sleep)
console.log("\nWaiting 10 seconds for PostgreSQL and Redis containers to initialize...");
run('node -e "setTimeout(() => {}, 10000)"');

// 4. Prisma operations
console.log("\n--- Setting up Database ---");
const backendDir = path.join(__dirname, '../backend');
try {
  run('npx prisma generate', backendDir);
  run('npx prisma migrate dev --name init', backendDir);
} catch (e) {
  console.warn("Prisma migration might have warnings, continuing...");
}

// 5. Seed Database
console.log("\n--- Seeding Database ---");
run('npm run seed');

console.log("\n=== Setup Complete! ===");
console.log("You can now run 'npm run dev' to start both the frontend and backend servers.");
