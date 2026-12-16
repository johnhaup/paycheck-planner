Pod::Spec.new do |s|
  s.name           = 'ThemeTransition'
  s.version        = '1.0.0'
  s.summary        = 'Cross-fades the window when the in-app theme changes'
  s.description    = 'Covers the key window with a snapshot of itself and fades it out over the re-themed app'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '17.0' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES'
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
