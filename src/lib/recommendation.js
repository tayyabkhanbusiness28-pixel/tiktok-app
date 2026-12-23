// Configurable heuristic ranking engine for the For You feed.
// Note: This is a transparent weighted ranking formula (not an ML model).

export const DEFAULT_RANKING_WEIGHTS = {
  watchTime: 2.0,
  completionRate: 3.0,
  like: 1.5,
  comment: 2.2,
  share: 3.0,
  bookmark: 2.5,
  followBoost: 1.8,
  interestMatch: 2.4,
  freshnessHalfLifeHours: 36,
};

export function scoreVideoForUser(video, userContext = {}, weights = DEFAULT_RANKING_WEIGHTS) {
  const views = Math.max(1, Number(video.viewsCount || 0));
  const likes = Number(video.likesCount || 0);
  const comments = Number(video.commentsCount || 0);
  const shares = Number(video.sharesCount || 0);
  const bookmarks = Number(video.bookmarksCount || 0);
  const avgWatchRatio = Math.min(1, Math.max(0, Number(video.completionRate || 0.45)));

  const engagementScore =
    ((likes * weights.like +
      comments * weights.comment +
      shares * weights.share +
      bookmarks * weights.bookmark) /
      Math.pow(views, 0.65)) *
    10;

  const watchScore = avgWatchRatio * weights.completionRate * 10;

  // Freshness decay
  const ageHours = video.createdAt
    ? Math.max(0, (Date.now() - new Date(video.createdAt).getTime()) / 3_600_000)
    : 24;
  const freshnessMultiplier = Math.pow(0.5, ageHours / weights.freshnessHalfLifeHours);

  // Interest & hashtag affinity
  const userInterests = new Set((userContext.interests || []).map((i) => String(i).toLowerCase()));
  const videoTags = (video.hashtags || []).map((t) => String(t).toLowerCase());
  const interestMatches = videoTags.filter((tag) => userInterests.has(tag)).length;
  const interestBoost = interestMatches * weights.interestMatch * 5;

  // Followed creator boost
  const creatorId = String(video.author?._id || video.author || "");
  const followedSet = new Set((userContext.followingIds || []).map(String));
  const followBoost = followedSet.has(creatorId) ? weights.followBoost * 6 : 0;

  // Penalize "not interested" videos
  const dismissedSet = new Set((userContext.notInterestedIds || []).map(String));
  if (dismissedSet.has(String(video._id || video.id))) {
    return -1000;
  }

  return Number(((engagementScore + watchScore + interestBoost + followBoost) * (0.4 + freshnessMultiplier * 0.6)).toFixed(4));
}

export function rankForYouFeed(videos = [], userContext = {}) {
  return [...videos]
    .map((video) => ({
      video,
      score: scoreVideoForUser(video, userContext),
    }))
    .filter((item) => item.score > -500)
    .sort((a, b) => b.score - a.score)
    .map((item) => ({ ...item.video, rankingScore: item.score }));
}
