Pod::Spec.new do |s|
  s.name = 'SSHLibs'
  s.version = '1.11.0'
  s.summary = 'Vendored libssh2 + OpenSSL xcframeworks (incl. iOS Simulator arm64)'
  s.homepage = 'https://github.com/apotocki/libssh2-iosx'
  s.license = { :type => 'BSD' }
  s.author = { 'Zync' => 'local' }
  s.platform = :ios, '15.1'
  s.static_framework = true
  s.source = { :path => '.' }
  s.vendored_frameworks = 'ssh2.xcframework', 'ssl.xcframework', 'crypto.xcframework'
end
