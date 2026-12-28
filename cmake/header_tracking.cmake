set(probe ${CMAKE_BINARY_DIR}/header_probe)
file(WRITE ${probe}/probe.h "")
file(WRITE ${probe}/probe.cpp "#include \"probe.h\"\n")
execute_process(
    COMMAND ${CMAKE_CXX_COMPILER} /nologo /showIncludes /Zs probe.cpp
    WORKING_DIRECTORY ${probe}
    OUTPUT_VARIABLE includes
    ERROR_VARIABLE includes
    ENCODING UTF-8
    COMMAND_ERROR_IS_FATAL ANY)
if(NOT includes MATCHES "\n([^\n]*[^ \n]:) +[^\n]*probe\\.h")
    message(FATAL_ERROR "Could not read which headers the compiler uses:\n${includes}")
endif()
set(CMAKE_C_CL_SHOWINCLUDES_PREFIX "${CMAKE_MATCH_1} ")
set(CMAKE_CXX_CL_SHOWINCLUDES_PREFIX "${CMAKE_MATCH_1} ")
