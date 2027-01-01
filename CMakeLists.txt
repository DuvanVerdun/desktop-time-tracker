cmake_minimum_required(VERSION 3.30)
project(DesktopTimeTracker VERSION 0.12.4 LANGUAGES C CXX RC)

option(TRACKER_ASAN "Catch memory bugs while the program runs" OFF)
option(TRACKER_LINT "Run clang-tidy on every file that is built" OFF)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_CXX_SCAN_FOR_MODULES OFF)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

include(cmake/header_tracking.cmake)
include(CTest)
include(cmake/sanitizer.cmake)
include(cmake/dependencies.cmake)
include(cmake/quality.cmake)

add_subdirectory(src)
if(BUILD_TESTING)
    add_subdirectory(tests)
endif()
