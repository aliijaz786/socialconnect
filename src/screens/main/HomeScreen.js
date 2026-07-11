import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  Alert,
  Modal,
  Dimensions
} from 'react-native';
import { useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import { db, FieldValue, storageService } from '../../firebase/config';
import PostItem from '../../components/posts/PostItem';
import Colors from '../../theme/Colors';
import Icon from 'react-native-vector-icons/Ionicons';

const { width, height } = Dimensions.get('window');

const HomeScreen = ({ navigation }) => {
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploadingStory, setUploadingStory] = useState(false);
  const [selectedStory, setSelectedStory] = useState(null);

  const { user } = useSelector((state) => state.auth);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (user?.uid) {
      const unsubscribePosts = fetchPosts();
      const unsubscribeStories = fetchStories();
      return () => {
        unsubscribePosts && unsubscribePosts();
        unsubscribeStories && unsubscribeStories();
      };
    }
  }, [user]);

  const fetchStories = () => {
    // Fetch stories from the last 24 hours
    const yesterday = new Date();
    yesterday.setHours(yesterday.getHours() - 24);

    return db.collection('stories')
      .where('createdAt', '>', yesterday)
      .orderBy('createdAt', 'desc')
      .onSnapshot((snapshot) => {
        if (!snapshot) return;
        const storiesList = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        // Group stories by user (optional, for now just show all)
        setStories(storiesList);
      }, error => {
        console.error("Stories fetch error:", error);
      });
  };

  const handleAddStory = () => {
    launchImageLibrary({ mediaType: 'photo', quality: 0.6 }, async (response) => {
      if (response.didCancel || response.errorCode) return;

      try {
        setUploadingStory(true);
        const asset = response.assets[0];
        if (!asset || !asset.uri) {
          throw new Error("No image selected");
        }

        const source = Platform.OS === 'android' ? asset.uri : asset.uri.replace('file://', '');
        const filename = `stories/${user.uid}_${Date.now()}.jpg`;
        const reference = storageService.ref(filename);

        // Upload file
        await reference.putFile(source);

        // Get URL
        const url = await reference.getDownloadURL();

        await db.collection('stories').add({
          userId: user.uid,
          userName: user.displayName || 'User',
          userImage: user.photoURL || '',
          imageUrl: url,
          createdAt: FieldValue.serverTimestamp(),
        });

        Alert.alert("Success", "Story uploaded!");
      } catch (error) {
        console.error("Story upload error:", error);
        let msg = "Could not upload story";
        if (error.code === 'storage/permission-denied') msg = "Storage permission denied";
        Alert.alert("Error", msg);
      } finally {
        setUploadingStory(false);
      }
    });
  };

  const fetchPosts = () => {
    return db.collection('posts')
      .orderBy('createdAt', 'desc')
      .limit(20)
      .onSnapshot(async (snapshot) => {
        if (!snapshot) {
          setLoading(false);
          setRefreshing(false);
          return;
        }

        if (!user?.uid) {
          // If user logs out or isn't available, we shouldn't be here anyway but safe to set loading false
          setLoading(false);
          setRefreshing(false);
          return;
        }

        try {
          const postsList = await Promise.all(snapshot.docs.map(async (doc) => {
            const data = doc.data();
            // Check if this specific user liked the post
            let isLiked = false;
            try {
              const likeDoc = await db.collection('posts').doc(doc.id)
                .collection('likes').doc(user.uid).get();
              isLiked = likeDoc.exists;
            } catch (likeErr) {
              console.log("Error checking like status:", likeErr);
            }

            return { ...data, id: doc.id, isLiked };
          }));

          setPosts(postsList);
        } catch (err) {
          console.log("Processing error:", err);
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      }, (error) => {
        if (error.message.includes('permission-denied')) {
          console.warn("Firestore: Waiting for authentication...");
        } else {
          console.error("Fetch error:", error);
        }
        setLoading(false);
        setRefreshing(false);
      });
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchPosts();
  };

  const handleLike = async (postId, isLiked) => {
    if (!user?.uid) return;
    try {
      const postRef = db.collection('posts').doc(postId);
      const likeRef = postRef.collection('likes').doc(user.uid);

      if (isLiked) {
        await likeRef.delete();
        await postRef.update({
          likesCount: FieldValue.increment(-1)
        });
      } else {
        await likeRef.set({
          userId: user.uid,
          timestamp: FieldValue.serverTimestamp(),
        });
        await postRef.update({
          likesCount: FieldValue.increment(1)
        });
      }
    } catch (error) {
      console.error('Error liking post:', error);
    }
  };

  const handleDelete = (postId) => {
    Alert.alert('Delete Post', 'Are you sure you want to delete this post?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await db.collection('posts').doc(postId).delete();
          } catch (e) {
            Alert.alert('Error', 'Could not delete post');
          }
        }
      },
    ]);
  };

  const handleEdit = (post) => {
    navigation.navigate('CreatePost', { post });
  };

  const renderStories = () => (
    <View style={styles.storySection}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.storyList}>
        <TouchableOpacity style={styles.storyItem} onPress={handleAddStory} disabled={uploadingStory}>
          <View style={styles.myStoryWrapper}>
            {uploadingStory ? (
              <ActivityIndicator size="small" color={Colors.primary} style={styles.storyAvatar} />
            ) : (
              <Image
                source={{ uri: user?.photoURL || 'https://ui-avatars.com/api/?name=' + user?.displayName }}
                style={styles.storyAvatar}
              />
            )}
            <View style={styles.addStoryBadge}>
              <Icon name="add" size={14} color="#fff" />
            </View>
          </View>
          <Text style={styles.storyUser} numberOfLines={1}>Your Story</Text>
        </TouchableOpacity>

        {stories.map(item => (
          <TouchableOpacity
            key={item.id}
            style={styles.storyItem}
            onPress={() => setSelectedStory(item)}
          >
            <View style={styles.storyRing}>
              <Image
                source={{ uri: item.userImage || `https://ui-avatars.com/api/?name=${item.userName}` }}
                style={styles.storyAvatar}
              />
            </View>
            <Text style={styles.storyUser} numberOfLines={1}>{item.userName}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* Story Viewer Modal */}
      <Modal visible={!!selectedStory} transparent animationType="fade">
        <View style={styles.storyModalContainer}>
          <TouchableOpacity
            style={styles.closeStory}
            onPress={() => setSelectedStory(null)}
          >
            <Icon name="close" size={30} color="#fff" />
          </TouchableOpacity>

          {selectedStory && (
            <>
              <View style={styles.storyHeader}>
                <Image
                  source={{ uri: selectedStory.userImage || `https://ui-avatars.com/api/?name=${selectedStory.userName}` }}
                  style={styles.storyHeaderAvatar}
                />
                <Text style={styles.storyHeaderText}>{selectedStory.userName}</Text>
              </View>
              <Image
                source={{ uri: selectedStory.imageUrl }}
                style={styles.fullStoryImage}
                resizeMode="contain"
              />
            </>
          )}
        </View>
      </Modal>

      {/* Professional Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity>
           <Text style={styles.logo}>SocialConnect</Text>
        </TouchableOpacity>
        <View style={styles.headerIcons}>
           <TouchableOpacity
             style={styles.headerBtn}
             onPress={() => navigation.navigate('CreatePost')}
           >
              <Icon name="add-circle-outline" size={28} color={Colors.text} />
           </TouchableOpacity>
           <TouchableOpacity style={styles.headerBtn}>
              <Icon name="heart-outline" size={28} color={Colors.text} />
           </TouchableOpacity>
           <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.navigate('Messages')}>
              <Icon name="chatbubble-ellipses-outline" size={26} color={Colors.text} />
           </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={posts}
        ListHeaderComponent={renderStories}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
        renderItem={({ item }) => (
          <PostItem
            post={item}
            onLike={() => handleLike(item.id, item.isLiked)}
            onProfilePress={(uid) => navigation.navigate('Profile', { screen: 'ProfileMain', params: { userId: uid } })}
            onComment={() => navigation.navigate('Comments', { postId: item.id })}
            onDelete={handleDelete}
            onEdit={handleEdit}
            onShare={() => {}}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="images-outline" size={80} color={Colors.border} />
            <Text style={styles.emptyText}>No posts yet</Text>
            <TouchableOpacity
              style={styles.createBtn}
              onPress={() => navigation.navigate('CreatePost')}
            >
              <Text style={styles.createBtnText}>Create your first post</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Floating Action Button to Add App/Post */}
      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 80 }]}
        onPress={() => navigation.navigate('CreatePost')}
      >
        <Icon name="add" size={30} color="#fff" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  fab: {
    position: 'absolute',
    right: 20,
    backgroundColor: Colors.primary,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 0.5,
    borderColor: '#efefef'
  },
  logo: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -1.2,
    fontFamily: 'System' // Or a custom cursive font if you have one
  },
  headerIcons: { flexDirection: 'row', alignItems: 'center' },
  headerBtn: { marginLeft: 18, padding: 2 },

  storySection: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderColor: '#efefef'
  },
  storyList: { paddingHorizontal: 12 },
  storyItem: { alignItems: 'center', marginRight: 16, width: 70 },
  storyRing: {
    padding: 2.5,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: Colors.storyBorder,
    marginBottom: 6
  },
  myStoryWrapper: {
    padding: 2.5,
    borderRadius: 32,
    marginBottom: 6,
    position: 'relative'
  },
  storyAvatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#f0f0f0' },
  addStoryBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff'
  },
  storyUser: { fontSize: 11, color: Colors.text, textAlign: 'center' },

  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100
  },
  emptyText: {
    fontSize: 18,
    color: Colors.textSecondary,
    marginTop: 15,
    fontWeight: '500'
  },
  createBtn: {
    marginTop: 20,
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8
  },
  createBtnText: { color: '#fff', fontWeight: '600' },

  // Story Modal Styles
  storyModalContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center'
  },
  closeStory: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10
  },
  storyHeader: {
    position: 'absolute',
    top: 50,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10
  },
  storyHeaderAvatar: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    borderWidth: 1,
    borderColor: '#fff'
  },
  storyHeaderText: {
    color: '#fff',
    marginLeft: 10,
    fontWeight: 'bold',
    fontSize: 16
  },
  fullStoryImage: {
    width: width,
    height: height * 0.8
  }
});

export default HomeScreen;
