#!/bin/bash

echo "🔄 Setting up MongoDB on macOS..."

# Check if Homebrew is installed
if ! command -v brew &> /dev/null; then
    echo "❌ Homebrew not installed. Installing Homebrew..."
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
fi

# Tap MongoDB
echo "📦 Tapping MongoDB repository..."
brew tap mongodb/brew

# Install MongoDB
echo "📥 Installing MongoDB Community Edition..."
brew install mongodb-community@7.0

# Start MongoDB
echo "🚀 Starting MongoDB service..."
brew services start mongodb-community@7.0

# Wait for MongoDB to start
sleep 3

# Check status
echo "✅ MongoDB status:"
brew services list | grep mongodb

# Test connection
echo "🔍 Testing MongoDB connection..."
if command -v mongosh &> /dev/null; then
    if mongosh --eval "db.adminCommand('ping')" &> /dev/null; then
        echo "✅ MongoDB is running and accessible!"
    else
        echo "⚠️  MongoDB is running but connection failed."
    fi
else
    echo "⚠️  mongosh not found. MongoDB may still be running."
fi

echo ""
echo "🎉 MongoDB setup complete!"
echo "📝 Connection string: mongodb://localhost:27017/transport"
echo ""
echo "Next steps:"
echo "1. cd server"
echo "2. npm install"
echo "3. npm run dev"

