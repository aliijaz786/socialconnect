import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Dimensions } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import Colors from '../../theme/Colors';
import { useSelector } from 'react-redux';

const { width } = Dimensions.get('window');

const PostItem = ({ post, onLike, onComment, onShare, onProfilePress, onDelete, onEdit }) => {
  const { user } = useSelector((state) => state.auth);
  const isMyPost = post.userId === user?.uid;

  const getTimeAgo = () => {
    if (!post.createdAt) return 'Just now';

    // Handle Firestore Timestamp vs JS Date
    const date = post.createdAt.toDate ? post.createdAt.toDate() : post.createdAt;
    return moment(date).fromNow();
  };

  return (
    <View style={styles.card}>
      {/* 1. Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.userRow} onPress={() => onProfilePress(post.userId)}>
          <Image
            source={{ uri: post.userImage || 'https://ui-avatars.com/api/?background=random&name=' + post.userName }}
            style={styles.avatar}
          />
          <View style={styles.userInfo}>
            <Text style={styles.username}>{post.userName}</Text>
            <Text style={styles.location}>Islamabad, Pakistan</Text>
          </View>
        </TouchableOpacity>

        {isMyPost ? (
          <View style={styles.myActions}>
            <TouchableOpacity onPress={() => onEdit(post)} style={styles.actionBtn}>
              <Icon name="create-outline" size={20} color={Colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onDelete(post.id)} style={styles.actionBtn}>
              <Icon name="trash-outline" size={20} color={Colors.accent} />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.moreBtn}>
            <Icon name="ellipsis-horizontal" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* 2. Content Area */}
      <View style={styles.contentArea}>
        {post.postImage ? (
          <Image source={{ uri: post.postImage }} style={styles.postImage} resizeMode="cover" />
        ) : (
          <View style={styles.textPostBg}>
             <Text style={styles.textPostContent}>{post.text}</Text>
          </View>
        )}
      </View>

      {/* 3. Action Bar */}
      <View style={styles.actionRow}>
        <View style={styles.leftActions}>
          <TouchableOpacity onPress={onLike} style={styles.actionIcon}>
            <Icon
              name={post.isLiked ? "heart" : "heart-outline"}
              size={26}
              color={post.isLiked ? Colors.accent : Colors.text}
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={onComment} style={styles.actionIcon}>
            <Icon name="chatbubble-outline" size={24} color={Colors.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onShare} style={styles.actionIcon}>
            <Icon name="paper-plane-outline" size={24} color={Colors.text} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity>
          <Icon name="bookmark-outline" size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>

      {/* 4. Details */}
      <View style={styles.details}>
        {post.likesCount > 0 && (
          <Text style={styles.likesText}>{post.likesCount.toLocaleString()} likes</Text>
        )}

        {post.postImage && post.text ? (
          <View style={styles.captionRow}>
            <Text style={styles.captionUser}>{post.userName}</Text>
            <Text style={styles.captionText}>{post.text}</Text>
          </View>
        ) : null}

        {post.commentsCount > 0 && (
          <TouchableOpacity onPress={onComment} style={styles.commentBtn}>
             <Text style={styles.commentCount}>View all {post.commentsCount} comments</Text>
          </TouchableOpacity>
        )}

        <Text style={styles.timeText}>{getTimeAgo()}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 12
  },
  userRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#f0f0f0',
    borderWidth: 0.5,
    borderColor: Colors.border
  },
  userInfo: { marginLeft: 12 },
  username: { fontWeight: '700', fontSize: 14, color: Colors.text },
  location: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  moreBtn: { padding: 4 },
  myActions: { flexDirection: 'row' },
  actionBtn: { padding: 5, marginLeft: 10 },

  contentArea: {
    width: width,
    minHeight: width * 0.7,
    backgroundColor: '#f9f9f9',
  },
  postImage: {
    width: width,
    aspectRatio: 1,
    backgroundColor: '#f0f0f0'
  },
  textPostBg: {
    width: width,
    height: 300,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    padding: 30,
    borderTopWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: '#f0f0f0'
  },
  textPostContent: {
    fontSize: 22,
    fontWeight: '500',
    color: Colors.text,
    textAlign: 'center',
    lineHeight: 32,
    letterSpacing: -0.5
  },

  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 12
  },
  leftActions: { flexDirection: 'row', alignItems: 'center' },
  actionIcon: { marginRight: 20 },

  details: { paddingHorizontal: 15, paddingBottom: 15 },
  likesText: { fontWeight: '700', fontSize: 14, color: Colors.text, marginBottom: 6 },
  captionRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 },
  captionUser: { fontWeight: '700', fontSize: 14, color: Colors.text, marginRight: 6 },
  captionText: { fontSize: 14, color: Colors.text, lineHeight: 18 },
  commentBtn: { marginTop: 4 },
  commentCount: { color: Colors.textSecondary, fontSize: 14 },
  timeText: { fontSize: 11, color: Colors.textSecondary, marginTop: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
});

export default PostItem;
