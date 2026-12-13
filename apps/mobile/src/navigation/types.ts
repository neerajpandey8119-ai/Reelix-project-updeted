export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Login: undefined;
  SignUp: undefined;
  Home: { createdDraftId?: string } | undefined;
  MediaPicker: undefined;
  Editor: { draftId: string };
  Profile: undefined;
  Settings: undefined;
};
