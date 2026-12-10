package com.grydfynd.opengame.dto;

public class OwnerCheckInRequest {
    private boolean checkedIn = true;

    public boolean isCheckedIn() { return checkedIn; }
    public void setCheckedIn(boolean checkedIn) { this.checkedIn = checkedIn; }
}
