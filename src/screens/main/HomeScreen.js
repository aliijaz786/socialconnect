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
  StatusBar
} from 'react-native';
import { useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { db, FieldValue } from '../../firebase/config';
import PostItem from '../../components/posts/PostItem';
import Colors from '../../theme/Colors';
import Icon from 'react-native-vector-icons/Ionicons';

const HomeScreen = ({ navigation }) => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useSelector((state) => state.auth);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (user?.uid) {
      const unsubscribe = fetchPosts();
      return () => unsubscribe && unsubscribe();
    }
  }, [user]);

  const fetchPosts = () => {
    return db.collection('posts')
      .orderBy('createdAt', 'desc')
      .onSnapshot(async (snapshot) => {
        if (!snapshot || !user?.uid) return;

        try {
          const postsList = await Promise.all(snapshot.docs.map(async (doc) => {
            const data = doc.data();
            // Check if this specific user liked the post
            const likeDoc = await db.collection('posts').doc(doc.id)
              .collection('likes').doc(user.uid).get();

            return { ...data, id: doc.id, isLiked: likeDoc.exists };
          }));

          setPosts(postsList);
          setLoading(false);
          setRefreshing(false);
        } catch (err) {
          console.log("Processing error:", err);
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

  const renderStories = () => (
    <View style={styles.storySection}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.storyList}>
        <TouchableOpacity style={styles.storyItem}>
          <View style={styles.myStoryWrapper}>
            <Image
              source={{ uri: user?.photoURL || 'https://ui-avatars.com/api/?name=' + user?.displayName }}
              style={styles.storyAvatar}
            />
            <View style={styles.addStoryBadge}>
              <Icon name="add" size={14} color="#fff" />
            </View>
          </View>
          <Text style={styles.storyUser} numberOfLines={1}>Your Story</Text>
        </TouchableOpacity>

        {[1, 2, 3, 4, 5, 6].map(i => (
          <TouchableOpacity key={i} style={styles.storyItem}>
            <View style={styles.storyRing}>
              <Image source={{ uri: `https://i.pravatar.cc/150?u=${i + 10}` }} style={styles.storyAvatar} />
            </View>
            <Text style={styles.storyUser} numberOfLines={1}>Friend_{i}</Text>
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
           <TouchableOpacity style={styles.headerBtn}>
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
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
  createBtnText: { color: '#fff', fontWeight: '600' }
});

export default HomeScreen;
