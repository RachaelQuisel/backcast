import React from 'react';
import { Image, StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { useVideoPlayer, VideoView, type VideoSource } from 'expo-video';
import { useIsFocused } from 'expo-router';
import { EXERCISE_IMAGES, EXERCISE_VIDEOS } from '@/constants/exercise-images';
import type { ExerciseId } from '@/constants/exercises';
import { useReduceMotion } from '@/hooks/use-reduce-motion';

type Props = {
  id: ExerciseId;
  /** Shared by the video and image, e.g. the card banner size and radius. */
  style: StyleProp<ViewStyle & ImageStyle>;
  accessibilityLabel: string;
};

/**
 * The demo for one exercise: its looping video if it has one, else its image,
 * else nothing.
 */
export function ExerciseMedia({ id, style, accessibilityLabel }: Props) {
  const video = EXERCISE_VIDEOS[id];
  if (video) {
    return <ExerciseVideo source={video} style={style} accessibilityLabel={accessibilityLabel} />;
  }
  const image = EXERCISE_IMAGES[id];
  if (image) {
    return (
      <Image
        source={image}
        style={style as StyleProp<ImageStyle>}
        resizeMode="cover"
        accessibilityLabel={accessibilityLabel}
      />
    );
  }
  return null;
}

/**
 * Muted, looping, no controls: it plays like the GIFs it replaces. Muted is
 * also what lets browsers autoplay it. With "reduce motion" on, it holds on
 * its first frame instead of playing. It also pauses while its screen is not
 * the one in front (for example, the dashboard behind an open log screen),
 * so hidden videos don't keep decoding and draining battery.
 *
 * It plays inside its card and never goes fullscreen. Without `playsInline`,
 * iPhone Safari opens any video fullscreen as soon as it starts playing, so
 * the dashboard's videos popped up on every visit. Taps pass through to the
 * card underneath, so tapping a card opens that exercise, not the video.
 */
function ExerciseVideo({
  source,
  style,
  accessibilityLabel,
}: {
  source: VideoSource;
  style: StyleProp<ViewStyle>;
  accessibilityLabel: string;
}) {
  const reduceMotion = useReduceMotion();
  const focused = useIsFocused();
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
  });

  React.useEffect(() => {
    // Wait for the OS answer: playing first and pausing after would flash
    // motion and reject the browser's play() promise.
    if (reduceMotion === null) return;
    if (reduceMotion || !focused) player.pause();
    else player.play();
  }, [player, reduceMotion, focused]);

  return (
    <View style={[style, styles.noTouch]}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        playsInline
        fullscreenOptions={{ enable: false }}
        allowsPictureInPicture={false}
        accessibilityLabel={accessibilityLabel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Clip the video to the card's rounded corners and let taps reach the card.
  noTouch: { overflow: 'hidden', pointerEvents: 'none' },
});
