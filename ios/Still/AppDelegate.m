#import "AppDelegate.h"
#import "ClockViewController.h"

@implementation AppDelegate

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)options {
    self.window = [[UIWindow alloc] initWithFrame:[UIScreen mainScreen].bounds];
    self.window.rootViewController = [[ClockViewController alloc] init];
    [self.window makeKeyAndVisible];
    return YES;
}

// Keeps the screen on while the clock is in front. iOS goes back to normal when it isn't.
- (void)applicationDidBecomeActive:(UIApplication *)application {
    application.idleTimerDisabled = YES;
}

- (void)applicationWillResignActive:(UIApplication *)application {
    application.idleTimerDisabled = NO;
}

@end
