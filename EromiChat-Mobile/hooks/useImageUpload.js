/**
 * useImageUpload.js  (NEW — shared hook)
 *
 * Shared image pick + upload logic used by:
 *   - EditProfileScreen  (avatar)
 *   - CreatePostScreen   (post image)
 *   - CreateItemScreen   (marketplace photo)
 *
 * Flow:
 *   1. launchImageLibraryAsync — user picks image from gallery
 *   2. Compress to max 800px, 70% JPEG quality (expo-image-manipulator)
 *   3. Upload to backend POST /api/upload as multipart/form-data
 *   4. Backend runs multer → S3 → returns { url }
 *   5. Returns the public S3 URL
 *
 * INSTALL: npx expo install expo-image-picker expo-image-manipulator
 */

import { useState }     from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as SecureStore from 'expo-secure-store';
import { API_URL }      from '../constants';

export const useImageUpload = () => {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  /**
   * Pick an image from the gallery and upload it.
   * Returns the public URL string, or null if cancelled/failed.
   *
   * @param {'avatar'|'post'|'marketplace'} folder - S3 folder prefix
   */
  const pickAndUpload = async (folder = 'uploads') => {
    setUploadError(null);

    // Request permission
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      setUploadError('Gallery permission is required to upload images.');
      return null;
    }

    // Launch picker
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: folder === 'avatar' ? [1, 1] : [4, 3],
      quality: 1, // we compress ourselves below
    });

    if (result.canceled) return null;

    const asset = result.assets[0];

    try {
      setUploading(true);

      // Compress: resize to max 800px wide, JPEG 70%
      const compressed = await ImageManipulator.manipulateAsync(
        asset.uri,
        [{ resize: { width: 800 } }],
        { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
      );

      // Build multipart form
      const formData = new FormData();
      formData.append('file', {
        uri:  compressed.uri,
        name: `upload_${Date.now()}.jpg`,
        type: 'image/jpeg',
      });
      formData.append('folder', folder);

      // Get auth token
      const token = await SecureStore.getItemAsync('accessToken');

      const response = await fetch(`${API_URL}/upload`, {
        method:  'POST',
        headers: {
          Authorization:  `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || 'Upload failed');
      }

      const data = await response.json();
      return data.url; // Public S3 URL

    } catch (e) {
      setUploadError(e.message || 'Upload failed. Please try again.');
      return null;
    } finally {
      setUploading(false);
    }
  };

  return { pickAndUpload, uploading, uploadError };
};
