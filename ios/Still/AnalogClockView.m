#import "AnalogClockView.h"

@implementation AnalogClockView

- (instancetype)initWithFrame:(CGRect)frame {
    if ((self = [super initWithFrame:frame])) {
        self.opaque = NO;
        self.backgroundColor = [UIColor clearColor];
        self.contentMode = UIViewContentModeRedraw;
        self.isAccessibilityElement = YES;
    }
    return self;
}

- (void)setDate:(NSDate *)date {
    _date = date;
    [self setNeedsDisplay];
}

static void StrokeLine(CGPoint center, CGFloat turn, CGFloat from, CGFloat to, CGFloat width, CGFloat alpha) {
    CGFloat angle = turn * 2 * (CGFloat)M_PI;
    CGPoint direction = CGPointMake(sin(angle), -cos(angle));
    UIBezierPath *path = [UIBezierPath bezierPath];
    [path moveToPoint:CGPointMake(center.x + direction.x * from, center.y + direction.y * from)];
    [path addLineToPoint:CGPointMake(center.x + direction.x * to, center.y + direction.y * to)];
    path.lineWidth = width;
    path.lineCapStyle = kCGLineCapRound;
    [[UIColor colorWithWhite:1 alpha:alpha] setStroke];
    [path stroke];
}

- (void)drawRect:(CGRect)rect {
    CGFloat radius = MIN(self.bounds.size.width, self.bounds.size.height) / 2 - 2;
    CGPoint center = CGPointMake(CGRectGetMidX(self.bounds), CGRectGetMidY(self.bounds));

    CGContextSetShadowWithColor(UIGraphicsGetCurrentContext(), CGSizeZero, 6, [UIColor colorWithWhite:0 alpha:0.5].CGColor);

    UIBezierPath *ring = [UIBezierPath bezierPathWithArcCenter:center radius:radius startAngle:0 endAngle:2 * M_PI clockwise:YES];
    [[UIColor colorWithWhite:1 alpha:0.35] setStroke];
    [ring stroke];

    for (NSInteger hour = 0; hour < 12; hour++) {
        BOOL quarter = hour % 3 == 0;
        StrokeLine(center, hour / 12.0, radius * (quarter ? 0.86 : 0.91), radius * 0.95, quarter ? 4 : 2, 0.9);
    }

    if (!self.date) { return; }
    NSDateComponents *time = [[NSCalendar currentCalendar] components:NSCalendarUnitHour | NSCalendarUnitMinute fromDate:self.date];
    CGFloat minute = time.minute / 60.0;
    StrokeLine(center, (time.hour % 12 + minute) / 12.0, -radius * 0.08, radius * 0.52, radius * 0.045, 1);
    StrokeLine(center, minute, -radius * 0.08, radius * 0.78, radius * 0.025, 1);
}

@end
