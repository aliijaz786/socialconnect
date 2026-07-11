import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, FlatList, ActivityIndicator, TouchableOpacity, Dimensions, Alert } from 'react-native';
import { useSelector } from 'react-redux';
import { db, FieldValue } from '../../firebase/config';
import Colors from '../../theme/Colors';
import Icon from 'react-native-vector-icons/Ionicons';

const { width } = Dimensions.get('window');

const ProfileScreen = ({ navigation, route }) => {
  const { user: currentUser } = useSelector((state) => state.auth);
  const targetUserId = route.params?.userId || currentUser?.uid;
  const isOwnProfile = !!currentUser?.uid && targetUserId === currentUser?.uid;

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [totalLikes, setTotalLikes] = useState(0);

  useEffect(() => {
    let unsubscribeUser = () => {};
    let unsubscribePosts = () => {};

    const setupData = async () => {
      if (!targetUserId) {
        setLoading(false);
        return;
      }

      try {
        // 1. Real-time User Profile & Stats
        unsubscribeUser = db.collection('users').doc(targetUserId).onSnapshot(doc => {
          if (!doc) return;
          if (doc.exists) {
            const data = doc.data();
            setProfile(data);
            setFollowersCount(data.followersCount || 0);
            setFollowingCount(data.followingCount || 0);
          }
        }, error => {
          console.error("Profile user fetch error:", error);
        });

        // 2. Check if current user is following this profile
        if (!isOwnProfile && currentUser?.uid) {
          const followDoc = await db.collection('users').doc(currentUser.uid)
            .collection('following').doc(targetUserId).get();
          setIsFollowing(followDoc.exists);
        }

        // 3. Real-time Posts & Total Likes
        unsubscribePosts = db.collection('posts').where('userId', '==', targetUserId)
          .onSnapshot(snapshot => {
            if (!snapshot) {
              setLoading(false);
              return;
            }
            const list = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
            setPosts(list);

            // Calculate total likes from all posts
            const likes = list.reduce((acc, curr) => acc + (curr.likesCount || 0), 0);
            setTotalLikes(likes);
            setLoading(false);
          }, error => {
            console.error("Profile posts fetch error:", error);
            setLoading(false);
          });

      } catch (e) {
        console.log(e);
        setLoading(false);
      }
    };

    setupData();
    return () => {
      unsubscribeUser();
      unsubscribePosts();
    };
  }, [targetUserId, currentUser?.uid]);

  const handleFollow = async () => {
    if (isOwnProfile || !currentUser?.uid) return;

    try {
      const myFollowingRef = db.collection('users').doc(currentUser.uid).collection('following').doc(targetUserId);
      const theirFollowersRef = db.collection('users').doc(targetUserId).collection('followers').doc(currentUser.uid);
      const myDocRef = db.collection('users').doc(currentUser.uid);
      const theirDocRef = db.collection('users').doc(targetUserId);

      if (isFollowing) {
        // Unfollow
        setIsFollowing(false);
        await myFollowingRef.delete();
        await theirFollowersRef.delete();
        await myDocRef.update({ followingCount: FieldValue.increment(-1) });
        await theirDocRef.update({ followersCount: FieldValue.increment(-1) });
      } else {
        // Follow
        setIsFollowing(true);
        await myFollowingRef.set({ timestamp: FieldValue.serverTimestamp() });
        await theirFollowersRef.set({ timestamp: FieldValue.serverTimestamp() });
        await myDocRef.update({ followingCount: FieldValue.increment(1) });
        await theirDocRef.update({ followersCount: FieldValue.increment(1) });
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Something went wrong. Please try again.");
      setIsFollowing(!isFollowing); // Revert UI
    }
  };

  const handleMessage = async () => {
    if (isOwnProfile || !currentUser?.uid) return;

    try {
      // Find existing chat
      const chatQuery = await db.collection('chats')
        .where('users', 'array-contains', currentUser.uid)
        .get();

      let chatDoc = chatQuery.docs.find(doc => doc.data().users.includes(targetUserId));

      if (!chatDoc) {
        // Create new chat
        chatDoc = await db.collection('chats').add({
          users: [currentUser.uid, targetUserId],
          lastMessage: '',
          updatedAt: FieldValue.serverTimestamp()
        });
        navigation.navigate('Home', { screen: 'Chat', params: { chatId: chatDoc.id, otherUserId: targetUserId } });
      } else {
        navigation.navigate('Home', { screen: 'Chat', params: { chatId: chatDoc.id, otherUserId: targetUserId } });
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Could not start chat");
    }
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.topSection}>
        <View style={styles.avatarContainer}>
          <Image
            source={{ uri: profile?.profilePic || 'https://ui-avatars.com/api/?background=random&name=' + profile?.fullName }}
            style={styles.avatar}
          />
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{posts.length}</Text>
            <Text style={styles.statLabel}>Posts</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{followersCount.toLocaleString()}</Text>
            <Text style={styles.statLabel}>Followers</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{followingCount.toLocaleString()}</Text>
            <Text style={styles.statLabel}>Following</Text>
          </View>
        </View>
      </View>

      <View style={styles.bioSection}>
        <Text style={styles.name}>{profile?.fullName || 'User'}</Text>
        <Text style={styles.bio}>{profile?.bio || "Social Connect User"}</Text>
      </View>

      <View style={styles.actionButtons}>
        {isOwnProfile ? (
          <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate('EditProfile', { profile })}>
            <Text style={styles.primaryBtnText}>Edit Profile</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.row}>
            <TouchableOpacity
              style={[styles.primaryBtn, isFollowing && styles.followingBtn, { flex: 1 }]}
              onPress={handleFollow}
            >
              <Text style={[styles.primaryBtnText, isFollowing && styles.followingBtnText]}>
                {isFollowing ? 'Following' : 'Follow'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.secondaryBtn, { marginLeft: 8 }]}
              onPress={handleMessage}
            >
              <Text style={styles.secondaryBtnText}>Message</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.tabBar}>
        <View style={styles.activeTab}>
          <Icon name="grid-outline" size={24} color={Colors.primary} />
        </View>
        <View style={styles.inactiveTab}>
          <Icon name="bookmark-outline" size={24} color={Colors.textSecondary} />
        </View>
      </View>
    </View>
  );

  if (loading) return <View style={styles.centered}><ActivityIndicator color={Colors.primary} /></View>;

  return (
    <View style={styles.container}>
      <FlatList
        data={posts}
        ListHeaderComponent={renderHeader}
        keyExtractor={item => item.id}
        numColumns={3}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.gridItem}>
             <Image source={{ uri: item.postImage || 'https://via.placeholder.com/150' }} style={styles.gridImage} />
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No posts to show.</Text>}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { paddingHorizontal: 15, paddingTop: 50 },
  topSection: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  avatarContainer: {
    padding: 3,
    borderRadius: 48,
    borderWidth: 1,
    borderColor: '#efefef'
  },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#f0f0f0' },
  statsRow: { flexDirection: 'row', flex: 1, justifyContent: 'space-around', marginLeft: 15 },
  statItem: { alignItems: 'center' },
  statNum: { fontSize: 18, fontWeight: '700', color: '#000' },
  statLabel: { fontSize: 13, color: Colors.text, marginTop: 1 },
  bioSection: { marginTop: 15, paddingHorizontal: 5 },
  name: { fontSize: 15, fontWeight: '700', color: '#000' },
  bio: { fontSize: 14, color: '#262626', marginTop: 2, lineHeight: 18 },
  actionButtons: { marginTop: 20, paddingHorizontal: 5 },
  row: { flexDirection: 'row', alignItems: 'center' },
  primaryBtn: {
    height: 34,
    borderRadius: 8,
    backgroundColor: '#efefef',
    justifyContent: 'center',
    alignItems: 'center'
  },
  primaryBtnText: { fontWeight: '600', color: '#000', fontSize: 14 },
  followingBtn: { backgroundColor: '#efefef' },
  followingBtnText: { color: '#000' },
  secondaryBtn: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#efefef',
    justifyContent: 'center',
    alignItems: 'center'
  },
  secondaryBtnText: { fontWeight: '600', color: '#000', fontSize: 14 },
  tabBar: {
    marginTop: 25,
    flexDirection: 'row',
    borderTopWidth: 0.5,
    borderColor: '#efefef'
  },
  activeTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: '#000'
  },
  inactiveTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10
  },
  gridItem: { width: width / 3, height: width / 3, padding: 1 },
  gridImage: { width: '100%', height: '100%', backgroundColor: '#f0f0f0' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: {
    textAlign: 'center',
    marginTop: 80,
    color: Colors.textSecondary,
    fontSize: 16
  }
});

export default ProfileScreen;
