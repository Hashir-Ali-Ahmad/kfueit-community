/**
 * Haptic Feedback Utility using Vibration API
 * Provides tactile feedback for user interactions
 */

class HapticFeedback {
  private isSupported: boolean;

  constructor() {
    this.isSupported = "vibrate" in navigator;
  }

  /**
   * Generic vibration function
   */
  private vibrate(pattern: number | number[]): void {
    if (!this.isSupported) return;
    navigator.vibrate(pattern);
  }

  /**
   * Light tap - for subtle feedback (buttons, toggles)
   */
  lightTap(): void {
    this.vibrate(10);
  }

  /**
   * Medium tap - for standard actions (like, bookmark)
   */
  mediumTap(): void {
    this.vibrate(20);
  }

  /**
   * Heavy tap - for important actions (post creation, deletion)
   */
  heavyTap(): void {
    this.vibrate(50);
  }

  /**
   * Success pattern - for successful operations
   */
  success(): void {
    this.vibrate([10, 50, 10]);
  }

  /**
   * Error pattern - for errors or warnings
   */
  error(): void {
    this.vibrate([100, 50, 100]);
  }

  /**
   * Notification pattern - for new notifications
   */
  notification(): void {
    this.vibrate([50, 100, 50]);
  }

  /**
   * Check if haptic feedback is supported
   */
  supported(): boolean {
    return this.isSupported;
  }

  /**
   * Stop all vibrations
   */
  stop(): void {
    if (this.isSupported) {
      navigator.vibrate(0);
    }
  }
}

// Export singleton instance
export const haptics = new HapticFeedback();
