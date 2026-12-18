// 반딱(ringsplayer) 한국어 개인 포크 빌드(버전 0.1.x) 전용 스위치.
// The upstream GitHub release check belongs to j-jmnz/middle-earth-player, so its daily request, the top update ribbon and
// Settings' "Check for updates" are turned off here: a fork build would otherwise keep offering the upstream 1.23.0 over
// this 0.1.0 build. The pure rules in offer.ts stay as they are (and keep their tests); only the app's entry points read this.
export const RELEASE_UPDATES_DISABLED = true;
