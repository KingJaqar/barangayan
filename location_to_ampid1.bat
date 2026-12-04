@echo off
adb devices -l
adb -s emulator-5554 shell am broadcast -a seed -n com.barangayan.phasezero.fused/fixture.Provider
