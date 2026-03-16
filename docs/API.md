# EromiChat - Complete API Reference

**Base URL**: `http://localhost:5000/api` (development)

## 📋 Quick Navigation

- [Authentication](#authentication)
- [Users](#users)
- [Posts](#posts)
- [Messages](#messages)
- [Events](#events)
- [Marketplace](#marketplace)
- [Notifications](#notifications)
- [Channels](#channels)
- [Polling](#polling)
- [Reports](#reports)
- [Error Codes](#error-codes)

---

## 🔐 Authentication

All endpoints except `/auth/*` require authentication. Include token in header:

```http
Authorization: Bearer {accessToken}
```

### Register
```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@comsats.edu.pk",
  "username": "john_doe",
  "password": "SecurePass123!",
  "courses": ["CS", "SE"]
}
```

**Response 201:**
```json
{
  "success": true,
  "message": "Registration successful. Please verify your email.",
  "data": {
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@comsats.edu.pk",
    "username": "john_doe"
  }
}
```

**Errors:**
- `400` - Invalid email domain (must be @comsats.edu.pk)
- `400` - Weak password
- `409` - Email already registered

### Verify Email
```http
GET /auth/verify/:token
```

**Response 200:**
```json
{
  "success": true,
  "message": "Email verified successfully. You can now log in."
}
```

### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@comsats.edu.pk",
  "password": "SecurePass123!"
}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "username": "john_doe",
      "email": "user@comsats.edu.pk",
      "avatar_url": "https://...",
      "is_admin": false,
      "is_banned": false
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Errors:**
- `401` - Invalid credentials
- `403` - Email not verified
- `403` - Account banned

### Refresh Token
```http
POST /auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Logout
```http
POST /auth/logout
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Logged out successfully."
}
```

### Forgot Password
```http
POST /auth/forgot-password
Content-Type: application/json

{
  "email": "user@comsats.edu.pk"
}
```

**Response 200:** (Always same response - prevents email enumeration)
```json
{
  "success": true,
  "message": "If that email is registered and verified, a reset link has been sent."
}
```

### Reset Password
```http
POST /auth/reset-password
Content-Type: application/json

{
  "token": "reset-token-from-email",
  "newPassword": "NewSecurePass456!"
}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Password reset successfully. Please log in again."
}
```

---

## 👥 Users

### Get My Profile
```http
GET /user/me
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "john_doe",
    "email": "user@comsats.edu.pk",
    "bio": "CS Student | Coffee lover",
    "avatar_url": "https://...",
    "courses": ["CS401", "SE301"],
    "is_verified": true,
    "created_at": "2024-01-15T10:30:00Z"
  }
}
```

### Update Profile
```http
PUT /user/me
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "username": "john_doe_updated",
  "bio": "New bio",
  "courses": ["CS401", "SE301", "AI201"]
}
```

**Response 200:** (Same structure as Get My Profile)

### Upload Avatar
```http
POST /user/me/avatar
Authorization: Bearer {accessToken}
Content-Type: multipart/form-data

[file: avatar.jpg]
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "avatar_url": "https://s3.amazonaws.com/eromichat/avatar-uuid.jpg"
  }
}
```

### Get User Profile
```http
GET /user/:userId
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "john_doe",
    "bio": "CS Student",
    "avatar_url": "https://...",
    "courses": ["CS401"],
    "is_verified": true,
    "created_at": "2024-01-15T10:30:00Z"
  }
}
```

### Block User
```http
POST /user/:userId/block
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "message": "User blocked successfully."
}
```

### Unblock User
```http
DELETE /user/:userId/block
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "message": "User unblocked successfully."
}
```

---

## 📝 Posts

### Get Channel Posts
```http
GET /posts/channel/:channelId?page=1&limit=25
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "posts": [
      {
        "id": "post-uuid-123",
        "content": "This is a public post",
        "author_id": "user-uuid-456",
        "author_username": "john_doe",
        "is_anonymous": false,
        "channel_id": "channel-uuid-789",
        "votes": {
          "upvotes": 24,
          "downvotes": 2,
          "userVote": 1
        },
        "comment_count": 5,
        "created_at": "2024-03-16T14:30:00Z",
        "updated_at": "2024-03-16T14:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 25,
      "total": 156,
      "hasMore": true
    }
  }
}
```

### Create Post
```http
POST /posts
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "channelId": "channel-uuid-789",
  "content": "This is my post content",
  "isAnonymous": false,
  "imageUrl": "https://..."  // optional
}
```

**Response 201:** (Same structure as individual post above)

**Rate Limited**: 200 posts per 15 minutes per user

### Vote on Post
```http
POST /posts/:postId/vote
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "voteType": "upvote"  // or "downvote"
}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "upvotes": 25,
    "downvotes": 2,
    "userVote": 1
  }
}
```

### Delete Post
```http
DELETE /posts/:postId
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Post deleted successfully."
}
```

---

## 💬 Comments

### Get Post Comments
```http
GET /posts/:postId/comments?page=1&limit=20
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "comments": [
      {
        "id": "comment-uuid",
        "content": "Great post!",
        "author_id": "user-uuid",
        "author_username": "jane_doe",
        "is_anonymous": false,
        "created_at": "2024-03-16T15:00:00Z"
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 5, "hasMore": false }
  }
}
```

### Add Comment
```http
POST /posts/:postId/comments
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "content": "Great post!",
  "isAnonymous": false
}
```

**Response 201:** (Same structure as individual comment above)

---

## 💌 Messages

### Get Messages with User
```http
GET /messages/:receiverId?page=1&limit=25
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "id": "msg-uuid",
        "sender_id": "user1-uuid",
        "receiver_id": "user2-uuid",
        "content": "Hello there!",
        "is_read": true,
        "created_at": "2024-03-16T14:30:00Z"
      }
    ],
    "recipientUser": {
      "id": "user2-uuid",
      "username": "jane_doe",
      "avatar_url": "https://..."
    }
  }
}
```

### Send Message
```http
POST /messages/:receiverId
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "content": "Hi! How are you?",
  "imageUrl": "https://..."  // optional
}
```

**Response 201:**
```json
{
  "success": true,
  "data": {
    "id": "msg-uuid",
    "sender_id": "user1-uuid",
    "receiver_id": "user2-uuid",
    "content": "Hi! How are you?",
    "is_read": false,
    "created_at": "2024-03-16T14:35:00Z"
  }
}
```

### Send Voice Message
```http
POST /messages/:receiverId/voice
Authorization: Bearer {accessToken}
Content-Type: multipart/form-data

[file: audio.mp3]
```

**Response 201:**
```json
{
  "success": true,
  "data": {
    "id": "msg-uuid",
    "sender_id": "user1-uuid",
    "receiver_id": "user2-uuid",
    "audio_url": "https://s3.amazonaws.com/eromichat/audio-uuid.mp3",
    "created_at": "2024-03-16T14:36:00Z"
  }
}
```

### Mark Message as Read
```http
PUT /messages/:messageId/read
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Message marked as read."
}
```

### Get Inbox Summary
```http
GET /messages/inbox/summary
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "totalUnread": 5,
    "conversations": [
      {
        "userId": "user-uuid",
        "username": "jane_doe",
        "avatar_url": "https://...",
        "lastMessage": "See you soon!",
        "lastMessageTime": "2024-03-16T14:30:00Z",
        "unreadCount": 2
      }
    ]
  }
}
```

---

## 🎫 Events

### Get Events
```http
GET /events?upcoming=true&page=1&limit=10
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "events": [
      {
        "id": "event-uuid",
        "title": "CS Career Fair 2024",
        "description": "Meet tech companies looking to hire...",
        "event_date": "2024-04-20T10:00:00Z",
        "location": "Auditorium A",
        "organizer_username": "admin_user",
        "rsvp_count": 127,
        "userRsvpStatus": "going"  // "going", "interested", "not_going", null
      }
    ],
    "pagination": { "page": 1, "limit": 10, "total": 45, "hasMore": true }
  }
}
```

### Create Event (Admin Only)
```http
POST /events
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "title": "Python Workshop",
  "description": "Learn Python basics",
  "event_date": "2024-04-15T15:00:00Z",
  "location": "Lab B"
}
```

**Response 201:** (Same structure as event above)

### RSVP to Event
```http
POST /events/:eventId/rsvp
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "status": "going"  // "going", "interested", "not_going"
}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "rsvp_count": 128,
    "userRsvpStatus": "going"
  }
}
```

---

## 🛍️ Marketplace

### Get Listings
```http
GET /marketplace?category=electronics&page=1&limit=20
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "listings": [
      {
        "id": "listing-uuid",
        "title": "Used PS5 Controller",
        "description": "Excellent condition, barely used",
        "category": "electronics",
        "price": 2500,
        "condition": "excellent",
        "seller_username": "john_doe",
        "image_url": "https://...",
        "created_at": "2024-03-10T12:00:00Z"
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 345, "hasMore": true }
  }
}
```

### Create Listing
```http
POST /marketplace
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "title": "Textbook - Algorithms",
  "description": "CLRS Algorithms textbook, 3rd edition",
  "category": "books",
  "price": 1500,
  "condition": "like_new"
}
```

**Response 201:** (Same structure as listing above)

### Delete Listing
```http
DELETE /marketplace/:listingId
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Listing deleted successfully."
}
```

---

## 🔔 Notifications

### Get Notifications
```http
GET /notifications?page=1&limit=20&unreadOnly=false
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "notif-uuid",
        "type": "post_comment",
        "title": "New comment on your post",
        "message": "jane_doe commented: Great post!",
        "related_id": "post-uuid",
        "is_read": false,
        "created_at": "2024-03-16T14:30:00Z"
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 156, "hasMore": true }
  }
}
```

### Mark Notification as Read
```http
PUT /notifications/:notificationId/read
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Notification marked as read."
}
```

### Get Unread Count
```http
GET /notifications/unread/count
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "unreadCount": 12
  }
}
```

---

## 📊 Polling

### Get Polls
```http
GET /polls?page=1&limit=10
Authorization: Bearer {accessToken}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "polls": [
      {
        "id": "poll-uuid",
        "question": "Best programming language?",
        "creator_username": "tech_admin",
        "total_votes": 342,
        "options": [
          { "id": "opt-1", "text": "Python", "votes": 156, "userVoted": true },
          { "id": "opt-2", "text": "JavaScript", "votes": 98, "userVoted": false },
          { "id": "opt-3", "text": "TypeScript", "votes": 88, "userVoted": false }
        ],
        "created_at": "2024-03-15T10:00:00Z"
      }
    ]
  }
}
```

### Vote on Poll
```http
POST /polls/:pollId/vote
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "optionId": "opt-1"
}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "total_votes": 343,
    "options": [
      { "id": "opt-1", "text": "Python", "votes": 157, "userVoted": true }
    ]
  }
}
```

---

## 🚨 Reports

### Report Content
```http
POST /reports
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "reported_type": "post",  // "post", "comment", "user", "message"
  "reported_id": "post-uuid-123",
  "reason": "inappropriate_content",  // predefined reasons
  "details": "This post violates community guidelines"
}
```

**Response 201:**
```json
{
  "success": true,
  "message": "Report submitted. Our team will review it."
}
```

---

## 🐛 Error Codes

| Code | Message | Solution |
|------|---------|----------|
| `400` | Bad Request | Check request format and required fields |
| `401` | Unauthorized | Include valid accessToken in header |
| `403` | Forbidden | You don't have permission for this action |
| `404` | Not Found | Resource doesn't exist or was deleted |
| `409` | Conflict | Resource already exists (e.g., duplicate email) |
| `422` | Validation Error | Check field validation errors in response |
| `429` | Too Many Requests | Rate limit exceeded, wait before retrying |
| `500` | Internal Server Error | Server error, try again or contact support |

---

## 📱 Socket.IO Events

See [Architecture - Socket.IO](ARCHITECTURE.md#message-flow-real-time) for detailed Socket.IO event flows.

### Client → Server Events
- `message:send` - Send direct message
- `message:typing` - Typing indicator
- `channel:join` - Join channel room
- `channel:leave` - Leave channel room
- `notification:acknowledge` - Mark notification as read

### Server → Client Events
- `message:received` - New message arrived
- `message:read` - Message read receipt
- `typing:notification` - User typing
- `post:created` - New post in channel
- `notification:new` - New notification

---

## 💡 Tips & Best Practices

### Rate Limiting
- Wait between requests if you get 429
- Batch operations when possible
- Use pagination to reduce payload size

### Real-Time Updates
- Connect to Socket.IO after login
- Use connection status indicator to inform users
- Reconnect automatically on connection loss

### Caching
- Cache user profile (rarely changes)
- Don't cache messages (may expire)
- Re-fetch after sensitive operations

### Error Handling
- Check `success` field first
- Read `message` for user-facing errors
- Check `data` for validation errors array

---

## See Also

- [Architecture & Data Flow](ARCHITECTURE.md)
- [Database Schema](DATABASE.md)
- [Security Documentation](SECURITY.md)
