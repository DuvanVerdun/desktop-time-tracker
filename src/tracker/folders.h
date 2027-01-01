#pragma once

#include <filesystem>

namespace tracker {

/// Returns where the data is kept, unless the user chooses another folder.
/// @throws std::system_error if Windows doesn't tell.
std::filesystem::path default_data_folder();

/// Returns the folder and name of this program.
/// @throws std::system_error if Windows doesn't tell.
std::filesystem::path program_path();

}
