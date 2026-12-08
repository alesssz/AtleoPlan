/**
 * What `make phone-setup` runs or downloads to install each program of the
 * phone commands, on each operating system.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { installStep, releaseAsset, TOOLS } from './phone-tools.mjs'

const ubuntu = { platform: 'linux', arch: 'x64', manager: 'apt-get' }

describe('installStep', () => {
  it('uses Homebrew on macOS and winget, without questions, on Windows', () => {
    for (const tool of Object.keys(TOOLS)) {
      assert.match(installStep(tool, { platform: 'darwin', arch: 'arm64', manager: 'brew' }).command, /^brew install /)
      assert.match(
        installStep(tool, { platform: 'win32', arch: 'x64', manager: 'winget' }).command,
        /^winget install --exact --id \S+ .*--accept-package-agreements --accept-source-agreements$/,
      )
    }
  })

  it('takes adb from the distribution on Linux', () => {
    assert.equal(installStep('adb', ubuntu).command, 'sudo apt-get install -y adb android-sdk-platform-tools-common')
    assert.equal(installStep('adb', { ...ubuntu, manager: 'dnf' }).command, 'sudo dnf install -y android-tools')
    assert.equal(installStep('adb', { ...ubuntu, manager: 'pacman', root: true }).command, 'pacman -S --needed --noconfirm android-tools')
  })

  it('adds the account to plugdev on Debian and Ubuntu only', () => {
    assert.match(installStep('adb', { ...ubuntu, plugdevUser: 'ada' }).command, / && sudo usermod -aG plugdev ada$/)
    assert.doesNotMatch(installStep('adb', { ...ubuntu, manager: 'dnf', plugdevUser: 'ada' }).command, /usermod/)
  })

  it('downloads the Linux programs the distribution does not package, or packages too old', () => {
    assert.equal(installStep('scrcpy', ubuntu).release?.repo, 'Genymobile/scrcpy')
    assert.match(installStep('scrcpy', { ...ubuntu, manager: 'pacman' }).command, /scrcpy/)
    assert.equal(installStep('responsively', ubuntu).release?.repo, 'responsively-org/responsively-app-releases')
  })

  it('says where to get what it cannot install', () => {
    assert.equal(installStep('scrcpy', { ...ubuntu, arch: 'arm64' }).hand, 'https://github.com/Genymobile/scrcpy/releases')
    assert.match(installStep('adb', { ...ubuntu, manager: undefined }).hand, /platform-tools/)
  })
})

describe('releaseAsset', () => {
  const sha256 = 'a'.repeat(64)
  const asset = (name, digest = `sha256:${sha256}`) => ({ name, digest, browser_download_url: `https://example.com/${name}` })
  const fileFor = arch => installStep('responsively', { ...ubuntu, arch }).release.file
  const release = { assets: ['ResponsivelyApp-2.0.0-arm64.AppImage', 'ResponsivelyApp-2.0.0.AppImage', 'latest-linux.yml'].map(name => asset(name)) }

  it('picks the file of the architecture', () => {
    assert.deepEqual(releaseAsset(release, fileFor('x64')), {
      name: 'ResponsivelyApp-2.0.0.AppImage',
      url: 'https://example.com/ResponsivelyApp-2.0.0.AppImage',
      sha256,
    })
    assert.equal(releaseAsset(release, fileFor('arm64')).name, 'ResponsivelyApp-2.0.0-arm64.AppImage')
  })

  it('refuses a release without the file, or a file without a SHA-256 to check', () => {
    assert.equal(releaseAsset({ assets: [] }, fileFor('x64')), null)
    assert.equal(releaseAsset({ assets: [asset('ResponsivelyApp-2.0.0.AppImage', null)] }, fileFor('x64')), null)
  })
})
