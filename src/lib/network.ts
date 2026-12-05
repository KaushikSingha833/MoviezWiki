import { db } from "./firebase";
import { doc, getDoc, setDoc, deleteDoc, writeBatch, collection, getDocs } from "firebase/firestore";
import { pushNotification } from "./notifications";
import { getMyProfile, UserProfile } from "./profiles";

/**
 * Executes a bidirectional graph update:
 * 1. Puts TargetUID into My "following" list.
 * 2. Puts MyUID into Target's "followers" list.
 */
export const followUser = async (myUid: string, targetUid: string, myUsername?: string): Promise<boolean> => {
  if (!myUid || !targetUid || myUid === targetUid) return false;

  try {
    const batch = writeBatch(db);

    const followingRef = doc(db, "users", myUid, "following", targetUid);
    batch.set(followingRef, { followedAt: new Date() });

    const followerRef = doc(db, "users", targetUid, "followers", myUid);
    batch.set(followerRef, { followedAt: new Date() });

    await batch.commit();

    if (myUsername) {
      await pushNotification(targetUid, "follow", myUid, myUsername);
    }
    
    return true;
  } catch (error) {
    console.error("Graph Error - followUser Failed:", error);
    return false;
  }
};

/**
 * Erases the bidirectional relationship.
 */
export const unfollowUser = async (myUid: string, targetUid: string): Promise<boolean> => {
  if (!myUid || !targetUid || myUid === targetUid) return false;

  try {
    const batch = writeBatch(db);

    const followingRef = doc(db, "users", myUid, "following", targetUid);
    batch.delete(followingRef);

    const followerRef = doc(db, "users", targetUid, "followers", myUid);
    batch.delete(followerRef);

    await batch.commit();
    return true;
  } catch (error) {
    console.error("Graph Error - unfollowUser Failed:", error);
    return false;
  }
};

/**
 * Evaluates the current state of a graph node (Are we following this target currently?)
 */
export const getFollowState = async (myUid: string, targetUid: string): Promise<boolean> => {
  if (!myUid || !targetUid) return false;

  try {
    const followingRef = doc(db, "users", myUid, "following", targetUid);
    const snap = await getDoc(followingRef);
    return snap.exists();
  } catch (error) {
    return false;
  }
};

/**
 * Resolves only active (non-deleted) user profiles for a network subcollection.
 * When the owner inspects their own network, orphaned UIDs from deleted accounts are pruned.
 */
async function resolveActiveNetworkProfiles(
  targetUid: string,
  type: "followers" | "following",
  currentUid?: string
): Promise<UserProfile[]> {
  const listRef = collection(db, "users", targetUid, type);
  const snap = await getDocs(listRef);
  if (snap.empty) return [];

  const isOwner = Boolean(currentUid && currentUid === targetUid);

  const resolved = await Promise.all(
    snap.docs.map(async (docSnap) => {
      const profile = await getMyProfile(docSnap.id);
      if (!profile && isOwner) {
        // Best-effort cleanup of orphaned UID doc left behind by deleted accounts
        deleteDoc(docSnap.ref).catch(() => {});
      }
      return profile;
    })
  );

  return resolved.filter((profile): profile is UserProfile => Boolean(profile));
}

/**
 * Extracts active numerical metrics for an Instagram-style persona dashboard.
 * Excludes orphaned references from deleted accounts so counts stay accurate.
 */
export const getNetworkCounts = async (targetUid: string, currentUid?: string) => {
  if (!targetUid) return { followers: 0, following: 0 };

  try {
    const [activeFollowers, activeFollowing] = await Promise.all([
      resolveActiveNetworkProfiles(targetUid, "followers", currentUid),
      resolveActiveNetworkProfiles(targetUid, "following", currentUid)
    ]);

    return {
      followers: activeFollowers.length,
      following: activeFollowing.length
    };
  } catch (error) {
    console.error("Network Metrics retrieval failed", error);
    return { followers: 0, following: 0 };
  }
};

/**
 * Extracts a concrete list of active user profiles representing the network (followers/following)
 */
export const getNetworkList = async (
  targetUid: string,
  type: "followers" | "following",
  currentUid?: string
): Promise<UserProfile[]> => {
  if (!targetUid) return [];

  try {
    return await resolveActiveNetworkProfiles(targetUid, type, currentUid);
  } catch (error) {
    console.error(`Failed to fetch ${type}:`, error);
    return [];
  }
};
