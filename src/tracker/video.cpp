#include "tracker/video.h"

#include <windows.h>

#include <audiopolicy.h>
#include <mmdeviceapi.h>
#include <powerbase.h>
#include <wrl/client.h>

#include <stdexcept>

#include "tracker/program_name.h"

namespace tracker {
namespace {

using Microsoft::WRL::ComPtr;

bool is_screen_kept_on() {
    ULONG state = 0;
    if (CallNtPowerInformation(SystemExecutionState, nullptr, 0, &state, sizeof(state)) != 0) {
        throw std::runtime_error("Could not ask Windows whether the screen is kept on");
    }
    return (state & ES_DISPLAY_REQUIRED) != 0;
}

bool belongs_to(IAudioSessionControl& session, const std::wstring& program) {
    ComPtr<IAudioSessionControl2> details;
    DWORD process = 0;
    return SUCCEEDED(session.QueryInterface(IID_PPV_ARGS(&details))) &&
           SUCCEEDED(details->GetProcessId(&process)) && program_name(process) == program;
}

bool plays_sound_on(IMMDevice& device, const std::wstring& program) {
    ComPtr<IAudioSessionManager2> manager;
    ComPtr<IAudioSessionEnumerator> sessions;
    int count = 0;
    if (FAILED(device.Activate(__uuidof(IAudioSessionManager2), CLSCTX_ALL, nullptr, &manager)) ||
        FAILED(manager->GetSessionEnumerator(&sessions)) || FAILED(sessions->GetCount(&count))) {
        return false;
    }
    for (int index = 0; index < count; ++index) {
        ComPtr<IAudioSessionControl> session;
        AudioSessionState state = AudioSessionStateInactive;
        if (SUCCEEDED(sessions->GetSession(index, &session)) &&
            SUCCEEDED(session->GetState(&state)) && state == AudioSessionStateActive &&
            belongs_to(*session.Get(), program)) {
            return true;
        }
    }
    return false;
}

/// Counts a device that fails as silent, because devices can be unplugged at any moment.
bool plays_sound(const std::wstring& program) {
    ComPtr<IMMDeviceEnumerator> enumerator;
    ComPtr<IMMDeviceCollection> devices;
    UINT count = 0;
    if (FAILED(CoCreateInstance(__uuidof(MMDeviceEnumerator), nullptr, CLSCTX_ALL,
                                IID_PPV_ARGS(&enumerator))) ||
        FAILED(enumerator->EnumAudioEndpoints(eRender, DEVICE_STATE_ACTIVE, &devices)) ||
        FAILED(devices->GetCount(&count))) {
        return false;
    }
    for (UINT index = 0; index < count; ++index) {
        ComPtr<IMMDevice> device;
        if (SUCCEEDED(devices->Item(index, &device)) && plays_sound_on(*device.Get(), program)) {
            return true;
        }
    }
    return false;
}

}

bool is_playing_video(const std::wstring& program) {
    return is_screen_kept_on() && plays_sound(program);
}

}
