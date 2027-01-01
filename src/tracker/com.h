#pragma once

namespace tracker {

/// Keeps the components of Windows (COM) ready on this thread while it exists.
class ComReady {
  public:
    /// @throws std::system_error if Windows refuses.
    ComReady();
    ~ComReady();
    ComReady(const ComReady&) = delete;
    ComReady& operator=(const ComReady&) = delete;
    ComReady(ComReady&&) = delete;
    ComReady& operator=(ComReady&&) = delete;
};

}
