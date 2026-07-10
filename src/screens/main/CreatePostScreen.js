import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Image,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform
} from 'react-native';
import { useSelector } from 'react-redux';
import { launchImageLibrary } from 'react-native-image-picker';
import Icon from 'react-native-vector-icons/Ionicons';
import { db, storageService, FieldValue } from '../../firebase/config';
import Colors from '../../theme/Colors';

const CreatePostScreen = ({ navigation, route }) => {
  const editingPost = route.params?.post;
  const [text, setText] = useState(editingPost?.text || '');
  const [image, setImage] = useState(editingPost?.postImage ? { uri: editingPost.postImage } : null);
  const [uploading, setUploading] = useState(false);
  const { user } = useSelector((state) => state.auth);

  const selectImage = () => {
    launchImageLibrary({ mediaType: 'photo', quality: 0.7 }, (response) => {
      if (!response.didCancel && !response.errorCode && response.assets) {
        setImage({ uri: response.assets[0].uri });
      }
    });
  };

  const handlePost = async () => {
    if (!user?.uid) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    if (!text && !image) {
      Alert.alert('Error', 'Please enter text or select an image');
      return;
    }

    setUploading(true);
    let imageUrl = editingPost?.postImage || null;

    try {
      // Image upload logic
      if (image && image.uri && (image.uri.startsWith('file://') || image.uri.startsWith('content://'))) {
        try {
          const filename = `posts/${user.uid}_${Date.now()}.jpg`;
          const reference = storageService.ref(filename);

          // On some Android versions, putFile works better with the raw path
          const uploadPath = Platform.OS === 'android' ? image.uri : image.uri.replace('file://', '');

          await reference.putFile(uploadPath);
          imageUrl = await reference.getDownloadURL();
        } catch (uploadError) {
          console.error("Upload Error:", uploadError);
          throw new Error("Failed to upload image. Check your internet or Firebase Storage rules.");
        }
      }

      if (editingPost) {
        // Update existing post
        await db.collection('posts').doc(editingPost.id).update({
          text: text,
          postImage: imageUrl,
          updatedAt: FieldValue.serverTimestamp(),
        });
        Alert.alert('Success', 'Post updated!');
      } else {
        // Create new post
        await db.collection('posts').add({
          userId: user.uid,
          userName: user.displayName || 'User',
          userImage: user.photoURL || '',
          text: text,
          postImage: imageUrl,
          likesCount: 0,
          commentsCount: 0,
          createdAt: FieldValue.serverTimestamp(),
        });
        Alert.alert('Success', 'Post created!');
      }

      navigation.goBack();
    } catch (error) {
      console.error("Post Creation Error:", error);
      Alert.alert('Error', error.message || 'Could not create post');
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="close" size={30} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{editingPost ? 'Edit Post' : 'New Post'}</Text>
        <TouchableOpacity onPress={handlePost} disabled={uploading}>
          {uploading ? <ActivityIndicator size="small" color={Colors.primary} /> : <Text style={styles.postText}>{editingPost ? 'Update' : 'Post'}</Text>}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <TextInput
          style={styles.input}
          placeholder="What's on your mind?"
          multiline
          value={text}
          onChangeText={setText}
        />
        {image && <Image source={image} style={styles.previewImage} />}

        <TouchableOpacity style={styles.imageBtn} onPress={selectImage}>
          <Icon name="image-outline" size={24} color={Colors.primary} />
          <Text style={styles.imageBtnText}>Add Photo</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: 15, alignItems: 'center', borderBottomWidth: 1, borderColor: '#eee' },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  postText: { fontSize: 18, fontWeight: 'bold', color: '#3498db' },
  content: { padding: 15 },
  input: { fontSize: 18, minHeight: 100, textAlignVertical: 'top' },
  previewImage: { width: '100%', height: 250, borderRadius: 10, marginTop: 15 },
  imageBtn: { flexDirection: 'row', alignItems: 'center', marginTop: 20 },
  imageBtnText: { marginLeft: 10, color: '#3498db', fontWeight: 'bold' }
});

export default CreatePostScreen;
