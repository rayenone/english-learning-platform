# MongoDB Setup Guide for EnglishAI

This guide will help you set up MongoDB for your EnglishAI platform.

## Option 1: MongoDB Atlas (Cloud - Recommended for Beginners)

MongoDB Atlas is a free cloud database service. No installation required!

### Steps:

1. **Create Account**
   - Go to https://www.mongodb.com/cloud/atlas/register
   - Sign up with your email or Google account

2. **Create a Cluster**
   - Click "Build a Database"
   - Choose "FREE" tier (M0 Sandbox)
   - Select a cloud provider and region close to you
   - Click "Create Cluster" (takes 3-5 minutes)

3. **Set Up Database Access**
   - Go to "Database Access" in the left menu
   - Click "Add New Database User"
   - Choose "Password" authentication
   - Create a username and strong password (SAVE THESE!)
   - Set privileges to "Read and write to any database"
   - Click "Add User"

4. **Set Up Network Access**
   - Go to "Network Access" in the left menu
   - Click "Add IP Address"
   - Click "Allow Access from Anywhere" (for development)
   - Click "Confirm"
   - **Note:** For production, restrict to specific IPs

5. **Get Connection String**
   - Go back to "Database" in the left menu
   - Click "Connect" on your cluster
   - Choose "Connect your application"
   - Copy the connection string
   - It looks like: `mongodb+srv://username:<password>@cluster.mongodb.net/`

6. **Update Your .env File**
   ```
   MONGODB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@cluster.mongodb.net/english-learning-platform?retryWrites=true&w=majority
   ```
   - Replace `YOUR_USERNAME` with your database username
   - Replace `YOUR_PASSWORD` with your database password
   - Keep `english-learning-platform` as the database name

7. **Test Connection**
   - Restart your server: `node server.js`
   - You should see "MongoDB connected" instead of connection error

## Option 2: Local MongoDB Installation

### Windows:

1. **Download MongoDB**
   - Go to https://www.mongodb.com/try/download/community
   - Download MongoDB Community Server (Windows)
   - Choose MSI installer

2. **Install**
   - Run the installer
   - Choose "Complete" installation
   - Check "Install MongoDB as a Service"
   - Keep default data and log directories
   - Click "Install"

3. **Verify Installation**
   ```powershell
   # Check if MongoDB service is running
   Get-Service MongoDB
   
   # Start MongoDB if not running
   net start MongoDB
   ```

4. **Update Your .env File**
   ```
   MONGODB_URI=mongodb://localhost:27017/english-learning-platform
   ```

5. **Test Connection**
   - Restart your server: `node server.js`
   - You should see "MongoDB connected"

### macOS:

1. **Install via Homebrew**
   ```bash
   # Install MongoDB
   brew tap mongodb/brew
   brew install mongodb-community
   
   # Start MongoDB
   brew services start mongodb-community
   ```

2. **Update Your .env File**
   ```
   MONGODB_URI=mongodb://localhost:27017/english-learning-platform
   ```

### Linux (Ubuntu/Debian):

1. **Install MongoDB**
   ```bash
   # Import MongoDB public key
   wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
   
   # Create list file
   echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
   
   # Update and install
   sudo apt-get update
   sudo apt-get install -y mongodb-org
   
   # Start MongoDB
   sudo systemctl start mongod
   sudo systemctl enable mongod
   ```

2. **Update Your .env File**
   ```
   MONGODB_URI=mongodb://localhost:27017/english-learning-platform
   ```

## Troubleshooting

### Connection Timeout Error
```
MongooseError: Operation `courses.find()` buffering timed out after 10000ms
```

**Solutions:**
1. Check if MongoDB is running:
   - Atlas: Check cluster status in MongoDB Atlas dashboard
   - Local: `net start MongoDB` (Windows) or `sudo systemctl status mongod` (Linux)

2. Verify connection string in `.env` file
3. Check firewall settings (allow port 27017 for local MongoDB)
4. For Atlas: Verify IP address is whitelisted in Network Access

### Authentication Failed

**Solutions:**
1. Double-check username and password in connection string
2. Ensure special characters in password are URL-encoded:
   - `@` → `%40`
   - `#` → `%23`
   - `$` → `%24`
   - `%` → `%25`

### Cannot Connect to Local MongoDB

**Solutions:**
1. Check if MongoDB service is running
2. Try restarting MongoDB:
   - Windows: `net stop MongoDB && net start MongoDB`
   - Linux: `sudo systemctl restart mongod`
   - macOS: `brew services restart mongodb-community`

## Seeding Initial Data

Once MongoDB is connected, you can seed initial course data:

```bash
node setup.js
```

This will create:
- Sample courses with lessons
- Example user accounts
- Course categories

## Database Management Tools

### MongoDB Compass (GUI)
- Download: https://www.mongodb.com/products/compass
- Connect using your connection string
- Visual interface for browsing and managing data

### VS Code Extension
- Install "MongoDB for VS Code" extension
- Connect to your database
- Query and manage data from VS Code

## Production Considerations

When deploying to production:

1. **Security**
   - Use strong passwords
   - Enable MongoDB authentication
   - Restrict network access to specific IPs
   - Enable SSL/TLS for connections

2. **Backups**
   - Atlas: Automatic backups included
   - Local: Set up automated backup scripts

3. **Performance**
   - Create indexes for frequently queried fields
   - Monitor query performance
   - Consider upgrading to paid Atlas tier for better performance

4. **Environment Variables**
   - Never commit `.env` file to version control
   - Use environment-specific connection strings
   - Store production credentials securely

## Need Help?

- MongoDB Documentation: https://docs.mongodb.com/
- MongoDB Community Forums: https://www.mongodb.com/community/forums/
- Contact us: support@englishai.com

## Quick Reference

### Common MongoDB Commands

```bash
# Start MongoDB
net start MongoDB                    # Windows
sudo systemctl start mongod          # Linux
brew services start mongodb-community # macOS

# Stop MongoDB
net stop MongoDB                     # Windows
sudo systemctl stop mongod           # Linux
brew services stop mongodb-community  # macOS

# Check MongoDB status
sc query MongoDB                     # Windows
sudo systemctl status mongod         # Linux
brew services list                   # macOS
```

### Connection String Format

**Local:**
```
mongodb://localhost:27017/database_name
```

**Atlas:**
```
mongodb+srv://username:password@cluster.mongodb.net/database_name?retryWrites=true&w=majority
```

**With Authentication (Local):**
```
mongodb://username:password@localhost:27017/database_name?authSource=admin
```
