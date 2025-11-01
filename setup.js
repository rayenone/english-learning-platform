#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🚀 English Learning Platform Setup');
console.log('=====================================\n');

// Check if Node.js is installed
try {
    const nodeVersion = process.version;
    console.log(`✅ Node.js ${nodeVersion} detected`);
} catch (error) {
    console.log('❌ Node.js not found. Please install Node.js first.');
    process.exit(1);
}

// Create necessary directories
const directories = [
    'uploads',
    'uploads/courses',
    'uploads/lessons',
    'uploads/profiles',
    'public/images',
    'public/images/courses',
    'public/images/instructors',
    'public/videos',
    'public/videos/lessons'
];

console.log('📁 Creating directories...');
directories.forEach(dir => {
    const dirPath = path.join(__dirname, dir);
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
        console.log(`   Created: ${dir}`);
    } else {
        console.log(`   Exists: ${dir}`);
    }
});

// Check for .env file
console.log('\n🔧 Checking environment configuration...');
const envPath = path.join(__dirname, '.env');
const envExamplePath = path.join(__dirname, '.env.example');

if (!fs.existsSync(envPath)) {
    if (fs.existsSync(envExamplePath)) {
        fs.copyFileSync(envExamplePath, envPath);
        console.log('   Created .env file from .env.example');
        console.log('   ⚠️  Please edit .env file with your actual values');
    } else {
        console.log('   ❌ .env.example not found');
    }
} else {
    console.log('   ✅ .env file exists');
}

// Check package.json and dependencies
console.log('\n📦 Checking dependencies...');
const packagePath = path.join(__dirname, 'package.json');
if (fs.existsSync(packagePath)) {
    console.log('   ✅ package.json found');
    console.log('   Run "npm install" to install dependencies');
} else {
    console.log('   ❌ package.json not found');
}

// Display setup instructions
console.log('\n🎯 Next Steps:');
console.log('==============');
console.log('1. Install Node.js (if not already installed): https://nodejs.org/');
console.log('2. Install dependencies: npm install');
console.log('3. Set up MongoDB (local or Atlas): https://www.mongodb.com/');
console.log('4. Get OpenAI API key: https://platform.openai.com/');
console.log('5. Get Stripe keys: https://stripe.com/');
console.log('6. Edit .env file with your configuration');
console.log('7. Populate sample data: node sample-data.js');
console.log('8. Start development server: npm run dev');
console.log('9. Open browser to: http://localhost:5000');

console.log('\n📚 Documentation:');
console.log('==================');
console.log('• README.md - Complete project documentation');
console.log('• SETUP.md - Detailed setup instructions');
console.log('• API documentation in README.md');

console.log('\n🔑 Required Environment Variables:');
console.log('===================================');
console.log('• MONGODB_URI - MongoDB connection string');
console.log('• JWT_SECRET - Secret key for JWT tokens');
console.log('• OPENAI_API_KEY - OpenAI API key for chatbot');
console.log('• STRIPE_SECRET_KEY - Stripe secret key');
console.log('• STRIPE_PUBLISHABLE_KEY - Stripe publishable key');

console.log('\n✨ Features Included:');
console.log('====================');
console.log('• User authentication & profiles');
console.log('• Subscription management (Stripe)');
console.log('• Video courses with exercises');
console.log('• AI chatbot (OpenAI GPT-4)');
console.log('• Progress tracking & analytics');
console.log('• Achievement system');
console.log('• Responsive dashboard');
console.log('• Voice interaction (placeholder)');

console.log('\n🎉 Setup complete! Follow the next steps above to get started.');
console.log('💡 Need help? Check SETUP.md for detailed instructions.\n');
