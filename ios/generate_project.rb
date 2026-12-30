#!/usr/bin/env ruby
# Recreates Still.xcodeproj after files are added or removed. Needs: gem install xcodeproj
require 'fileutils'
require 'xcodeproj'

root = __dir__
path = File.join(root, 'Still.xcodeproj')
FileUtils.rm_rf(path)
project = Xcodeproj::Project.new(path)
app = project.new_target(:application, 'Still', :ios, '9.0', nil, :objc)
tests = project.new_target(:ui_test_bundle, 'StillUITests', :ios, '9.0', nil, :objc)
tests.add_dependency(app)

sources = project.main_group.new_group('Still', 'Still')
Dir[File.join(root, 'Still', '*')].sort.each do |file|
  reference = sources.new_file(File.basename(file))
  case File.extname(file)
  when '.m' then app.add_file_references([reference])
  when '.xcassets', '.storyboard' then app.add_resources([reference])
  end
end
test_group = project.main_group.new_group('StillUITests', 'StillUITests')
tests.add_file_references([test_group.new_file('StillUITests.m')])

# The default Foundation reference names one SDK version; modules link it without that.
[app, tests].each { |target| target.frameworks_build_phase.clear }
project.frameworks_group.clear

app.build_configurations.each do |configuration|
  configuration.build_settings.merge!(
    'PRODUCT_BUNDLE_IDENTIFIER' => 'ca.rayaq.still', 'INFOPLIST_FILE' => 'Still/Info.plist',
    'ASSETCATALOG_COMPILER_APPICON_NAME' => 'AppIcon', 'TARGETED_DEVICE_FAMILY' => '2',
    'CODE_SIGN_STYLE' => 'Automatic', 'CLANG_ENABLE_OBJC_ARC' => 'YES', 'CLANG_ENABLE_MODULES' => 'YES'
  )
end
tests.build_configurations.each do |configuration|
  configuration.build_settings.merge!(
    'PRODUCT_BUNDLE_IDENTIFIER' => 'ca.rayaq.still.tests', 'TEST_TARGET_NAME' => 'Still', 'TARGETED_DEVICE_FAMILY' => '2',
    'GENERATE_INFOPLIST_FILE' => 'YES', 'CODE_SIGN_STYLE' => 'Automatic', 'CLANG_ENABLE_OBJC_ARC' => 'YES', 'CLANG_ENABLE_MODULES' => 'YES'
  )
end
project.save

scheme = Xcodeproj::XCScheme.new
scheme.configure_with_targets(app, tests)
scheme.save_as(path, 'Still')
