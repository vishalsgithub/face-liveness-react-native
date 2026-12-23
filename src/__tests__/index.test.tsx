import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('../NativeFaceLiveness', () => ({
  __esModule: true,
  default: { detectInFile: jest.fn() },
}));
jest.mock('../FaceLivenessCameraNativeComponent', () => ({
  __esModule: true,
  default: 'NativeCamera',
}));

import { FaceLivenessCamera } from '../index';

const event = {
  hasFace: true,
  isLive: true,
  livenessScore: 0.99,
  detectionConfidence: 1,
  frameX: 0,
  frameY: 0,
  frameWidth: 10,
  frameHeight: 10,
  boundsX: 100,
  boundsY: -5.5,
  boundsWidth: 200,
  boundsHeight: 200,
  imageWidth: 480,
  imageHeight: 640,
  processingTimeMs: 20,
  consecutiveLiveFrames: 8,
  isVerified: true,
  guidance: 0,
  photoUri: 'file:///cache/a.jpg',
  photoFaceX: 300.5,
};

let tree: ReactTestRenderer | undefined;
async function render(element: React.JSX.Element) {
  await act(async () => {
    if (tree) tree.update(element);
    else tree = create(element);
  });
  return tree!.root.findByType('NativeCamera' as never).props;
}

beforeEach(() => {
  tree = undefined;
  Platform.OS = 'ios';
});
afterEach(async () => {
  await act(async () => tree?.unmount());
  jest.restoreAllMocks();
});

test('onVerified returns the photo with face bounds inside it', async () => {
  const onVerified = jest.fn();
  const props = await render(
    <FaceLivenessCamera capturePhoto onVerified={onVerified} />
  );
  expect(props.capturePhoto).toBe(true);
  props.onVerified({ nativeEvent: event });
  expect(onVerified).toHaveBeenCalledWith(
    expect.objectContaining({
      isVerified: true,
      guidance: 'ok',
      photo: {
        uri: 'file:///cache/a.jpg',
        width: 480,
        height: 640,
        faceBounds: { x: 300, y: 0, width: 180, height: 195 },
      },
    })
  );
});

test('photo is null when none was saved, and capture is off by default', async () => {
  const onVerified = jest.fn();
  const props = await render(<FaceLivenessCamera onVerified={onVerified} />);
  expect(props.capturePhoto).toBe(false);
  props.onVerified({ nativeEvent: { ...event, photoUri: '' } });
  expect(onVerified).toHaveBeenCalledWith(
    expect.objectContaining({ photo: null })
  );
});

test('guidance is mapped, and unknown values never read as ok', async () => {
  const onResult = jest.fn();
  const props = await render(<FaceLivenessCamera onResult={onResult} />);
  props.onLivenessResult({ nativeEvent: { ...event, guidance: 4 } });
  props.onLivenessResult({ nativeEvent: { ...event, guidance: 99 } });
  expect(onResult.mock.calls.map(([r]) => (r as any).guidance)).toEqual([
    'move-back',
    'not-live',
  ]);
});

test('Android asks for permission only when active, and recovers after settings', async () => {
  Platform.OS = 'android';
  const request = jest
    .spyOn(PermissionsAndroid, 'request')
    .mockResolvedValue('denied');
  jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
  let onChange: (state: 'active') => void = () => {};
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, cb) => {
    onChange = cb as typeof onChange;
    return { remove: () => {} } as never;
  });
  const onError = jest.fn();

  await render(<FaceLivenessCamera active={false} onError={onError} />);
  expect(request).not.toHaveBeenCalled();

  let props = await render(<FaceLivenessCamera onError={onError} />);
  expect(onError).toHaveBeenCalledWith(
    expect.objectContaining({ code: 'permission-denied' })
  );
  expect(props.active).toBe(false);

  await act(async () => onChange('active'));
  props = tree!.root.findByType('NativeCamera' as never).props;
  expect(props.active).toBe(true);
});
