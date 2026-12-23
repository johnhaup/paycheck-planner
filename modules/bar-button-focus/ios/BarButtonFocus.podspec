Pod::Spec.new do |s|
  s.name           = 'BarButtonFocus'
  s.version        = '1.0.0'
  s.summary        = 'Moves VoiceOver focus to a navigation bar button'
  s.description    = 'Finds a native bar button item by its accessibility label and moves the VoiceOver cursor to it'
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
