package com.sdv.api.diagram.dto;

public class ShareResponse {
    private String shareCode;

    public ShareResponse(String shareCode) {
        this.shareCode = shareCode;
    }
    public String getShareCode() { return shareCode; }
}