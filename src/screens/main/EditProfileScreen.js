import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
  ActivityIndicator
} from 'react-native';
import { useDispatch } from 'react-redux';
import { launchImageLibrary } from 'react-native-image-picker';
import { responsiveHeight, responsiveWidth, responsiveFontSize } from 'react-native-responsive-dimensions';
import Icon from 'react-native-vector-icons/Ionicons';
import { db, storageService, authService } from '../../firebase/config';
import { setUser } from '../../redux/slices/authSlice';
import Colors from '../../theme/Colors';
import CustomInput from '../../components/common/CustomInput';
import CustomButton from '../../components/common/CustomButton';

const EditProfileScreen = ({ navigation, route }) => {
  const profile = route.params?.profile;
  const dispatch = useDispatch();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [image, setImage] = useState(profile?.profilePic ? { uri: profile.profilePic } : null);
  const [loading, setLoading] = useState(false);

  const selectImage = () => {
    launchImageLibrary({ mediaType: 'photo', quality: 0.7 }, (response) => {
      if (!response.didCancel && !response.errorCode) {
        setImage({ uri: response.assets[0].uri });
      }
    });
  };

  const handleUpdate = async () => {
    if (!profile?.uid) return;
    if (!fullName) {
      Alert.alert('Error', 'Full Name is required');
      return;
    }

    setLoading(true);
    try {
      let profilePicUrl = profile?.profilePic || '';

      // 1. Upload new image if selected (ensure it's a local file)
      if (image && image.uri && (image.uri.startsWith('file://') || image.uri.startsWith('content://'))) {
        const reference = storageService.ref(`profiles/${profile.uid}.jpg`);
        await reference.putFile(image.uri);
        profilePicUrl = await reference.getDownloadURL();
      }

      // 2. Update Firestore
      await db.collection('users').doc(profile.uid).update({
        fullName,
        bio,
        profilePic: profilePicUrl,
      });

      // 3. Update Firebase Auth Profile
      await authService.currentUser.updateProfile({
        displayName: fullName,
        photoURL: profilePicUrl,
      });

      // 4. Update Redux
      dispatch(setUser({
        uid: profile.uid,
        email: profile.email,
        displayName: fullName,
        photoURL: profilePicUrl,
      }));

      Alert.alert('Success', 'Profile updated successfully');
      navigation.goBack();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="close" size={30} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <TouchableOpacity onPress={handleUpdate} disabled={loading}>
          {loading ? (
            <ActivityIndicator size="small" color={Colors.primary} />
          ) : (
            <Text style={styles.saveText}>Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.imageContainer}>
        <TouchableOpacity onPress={selectImage}>
          <Image
            source={image ? image : { uri: 'https://via.placeholder.com/150' }}
            style={styles.profileImage}
          />
          <View style={styles.cameraIcon}>
            <Icon name="camera" size={20} color={Colors.white} />
          </View>
        </TouchableOpacity>
        <TouchableOpacity onPress={selectImage}>
          <Text style={styles.changePhotoText}>Change Profile Photo</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.form}>
        <CustomInput
          label="Full Name"
          value={fullName}
          onChangeText={setFullName}
          placeholder="Enter your full name"
        />
        <CustomInput
          label="Bio"
          value={bio}
          onChangeText={setBio}
          placeholder="Enter your bio"
          multiline
          style={{ height: responsiveHeight(10), textAlignVertical: 'top' }}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: Colors.white,
    paddingTop: responsiveHeight(5),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: responsiveWidth(5),
    paddingBottom: responsiveHeight(2),
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    fontSize: responsiveFontSize(2.2),
    fontWeight: 'bold',
    color: Colors.text,
  },
  saveText: {
    fontSize: responsiveFontSize(2),
    fontWeight: 'bold',
    color: Colors.primary,
  },
  imageContainer: {
    alignItems: 'center',
    marginVertical: responsiveHeight(3),
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.border,
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: Colors.primary,
    padding: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.white,
  },
  changePhotoText: {
    marginTop: responsiveHeight(1.5),
    color: Colors.primary,
    fontSize: responsiveFontSize(1.8),
    fontWeight: '600',
  },
  form: {
    paddingHorizontal: responsiveWidth(5),
  },
});

export default EditProfileScreen;
