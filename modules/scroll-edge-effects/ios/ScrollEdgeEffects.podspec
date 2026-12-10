Pod::Spec.new do |s|
  s.name           = 'ScrollEdgeEffects'
  s.version        = '1.0.0'
  s.summary        = 'Turns off the iOS 26 scroll-edge effects of a wrapped scroll view'
  s.description    = 'A container view that hides the top, bottom, left and right edge effects of the scroll view inside it'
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
