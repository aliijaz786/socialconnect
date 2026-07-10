# SocialConnect 📱

SocialConnect is a full-featured social media application built with **React Native** and **Firebase**. It allows users to connect, share posts, upload stories, and chat in real-time.

## 🚀 Features

- **Authentication**: Secure Login and Signup using Firebase Auth.
- **Feed**: View real-time posts from users with like and comment functionality.
- **Stories**: Upload and view stories (24-hour expiry logic).
- **Messaging**: Real-time one-on-one chat system with a typing interface.
- **Profile**: Customizable user profiles with post history, followers/following counts.
- **Search**: Discover other users through a prefix-based search system.
- **Settings**: Manage notification preferences (Followers, Likes, Messages, etc.).
- **Professional UI**: Built with a clean Instagram-inspired design.

---

## 🛠️ Setup Instructions

Follow these steps to get the project running on your local machine:

### 1. Prerequisites
- Node.js (>= 18)
- React Native CLI
- Android Studio / Xcode
- A Firebase Project

### 2. Installation
```sh
# Clone the repository
git clone https://github.com/your-username/socialconnect.git

# Navigate to project folder
cd socialconnect

# Install dependencies
npm install
```

### 3. Firebase Configuration
- Create a project on [Firebase Console](https://console.firebase.google.com/).
- Enable **Authentication** (Email/Password).
- Enable **Cloud Firestore** in test mode.
- Enable **Firebase Storage**.
- Download `google-services.json` and place it in:  
  `socialconnect/android/app/`

### 4. Running the App
```sh
# Step 1: Start Metro Bundler
npx react-native start

# Step 2: Run on Android (Keep your device connected)
npx react-native run-android
```

---

## 📝 Troubleshooting

- **Metro Connection**: If the app doesn't connect to Metro on a physical device, run:  
  `adb reverse tcp:8081 tcp:8081`
- **Image Uploads**: Ensure Firebase Storage rules allow writes and the project is on the Blaze plan if required by Firebase.
- **Missing Icons**: Ensure `react-native-vector-icons` is correctly linked.

---

## 📦 Deployment (Build APK)
To generate a debug APK for testing:
```sh
cd android
./gradlew assembleDebug
```
The APK will be generated at:  
`android/app/build/outputs/apk/debug/app-debug.apk`

---

## 👨‍💻 Developed By
**Ali Developers**  
*Week 6 Submission - Social Media App Project*
